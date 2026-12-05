import type { IAutoMovieLoftChain, IAutoMovieLoftSectionConnectSpanMixed, IAutoMovieLoftSectionLegacy, IAutoMovieLoftSectionPhase, IAutoMovieViewSectionField } from "@automovie/interface";
import { AutoMovieEngineLoftSectionBoundary } from "../../../geometry/AutoMovieEngineLoftSectionBoundary";
import { AutoMovieEngineLoftSectionLegacy } from "../../../geometry/AutoMovieEngineLoftSectionLegacy";
import { AutoMovieEngineLoftSectionNative } from "../../../geometry/AutoMovieEngineLoftSectionNative";
import { AutoMovieEngineLoftViewRead } from "../../../geometry/AutoMovieEngineLoftViewRead";

import { present } from "./present";
import type { Weight } from "./Weight";
import type { Family } from "./Family";
import type { Owner } from "./Owner";
import { owner } from "./types/owner";
import { admitted } from "./admitted";
import { extension } from "./extension";
import { weight } from "./types/weight";
import { phaseProduct } from "./phaseProduct";

/**
 * Prepare the section phase reader at a station.
 *
 * Returns `null` for a chain without explicit section sources or a station
 * without an owner.
 */
export function phase(
  chain: IAutoMovieLoftChain,
  station: number,
): ((phi: number) => IAutoMovieLoftSectionPhase) | null {
  if (!present(chain)) return null;
  const selected: Owner | null = owner(chain, station);
  if (selected === null) return null;
  if (selected.kind === "source")
    return AutoMovieEngineLoftSectionNative.phase(
      admitted(AutoMovieEngineLoftViewRead.values(selected.data, station)),
    );
  if (selected.kind === "family") return familyPhase(selected.field);
  const span: Owner & { kind: "span" } = selected;
  if (span.span.kind === "native")
    return AutoMovieEngineLoftSectionNative.phase(
      admitted(
        AutoMovieEngineLoftSectionBoundary.values(span.span.law, station),
      ),
    );
  const mixed: IAutoMovieLoftSectionConnectSpanMixed = span.span;
  const w: Weight = weight(mixed, station);
  if (
    w[0] === 0 &&
    mixed.basis.kind === "endpoint" &&
    station === mixed.basis.binding.station
  )
    return familyPhase(mixed.basis.field);
  if (w[1] === 0) return nativePhase(mixed, station);
  const other: (phi: number) => IAutoMovieLoftSectionPhase = otherPhase(
    mixed,
    station,
  );
  if (w[0] === 0) return other;
  const native: (phi: number) => IAutoMovieLoftSectionPhase = nativePhase(
    mixed,
    station,
  );
  return (phi: number): IAutoMovieLoftSectionPhase =>
    phaseProduct(native(phi), other(phi), w);
}

/**
 * Read a mixed span's native law at a station.
 *
 * It is the scalar bridge or the view source it names.
 */
function nativePhase(
  span: IAutoMovieLoftSectionConnectSpanMixed,
  station: number,
): (phi: number) => IAutoMovieLoftSectionPhase {
  return AutoMovieEngineLoftSectionNative.phase(
    admitted(
      span.native.kind === "view"
        ? AutoMovieEngineLoftViewRead.values(span.native, station)
        : AutoMovieEngineLoftSectionBoundary.values(span.native, station),
    ),
  );
}

/**
 * Read a mixed span's opposite law at a station.
 *
 * It is the bound basis endpoint's quadratic extension or the view source it
 * names.
 */
function otherPhase(
  span: IAutoMovieLoftSectionConnectSpanMixed,
  station: number,
): (phi: number) => IAutoMovieLoftSectionPhase {
  if (span.basis.kind === "view")
    return AutoMovieEngineLoftSectionNative.phase(
      admitted(AutoMovieEngineLoftViewRead.values(span.basis, station)),
    );
  const basis: IAutoMovieLoftSectionLegacy.IPrepared = extension(
    span,
    station,
    0,
  );
  return (phi: number): IAutoMovieLoftSectionPhase =>
    AutoMovieEngineLoftSectionLegacy.phase(basis, phi);
}

/** Read a complete endpoint family's values without station derivatives. */
function familyPhase(
  field: Family,
): (phi: number) => IAutoMovieLoftSectionPhase {
  // Point and derivative readers must keep the same declared native geometry.
  if (field.kind === "native")
    return AutoMovieEngineLoftSectionNative.phase({
      extents: field.inputs.extents.map(
        (row: readonly number[]): number => row[0]!,
      ),
      shoulders: field.inputs.shoulders.map(
        (row: readonly number[]): number => row[0]!,
      ),
      ...(field.inputs.touch === undefined
        ? {}
        : {
            touch: field.inputs.touch.map(
              (row: readonly number[]): number => row[0]!,
            ),
          }),
      ...(field.inputs.splits === undefined
        ? {}
        : {
            splits: field.inputs.splits.map(
              (split: IAutoMovieViewSectionField.IStationJet[]): number[] =>
                split.map((row: readonly number[]): number => row[0]!),
            ),
          }),
      ...(field.inputs.pieces === undefined
        ? {}
        : {
            pieces: field.inputs.pieces.map(
              (
                pieces: IAutoMovieViewSectionField.IStationJet[][],
              ): number[][] =>
                pieces.map(
                  (split: IAutoMovieViewSectionField.IStationJet[]): number[] =>
                    split.map((row: readonly number[]): number => row[0]!),
                ),
            ),
          }),
    });
  const basis: IAutoMovieLoftSectionLegacy.IPrepared = {
    kind: "value",
    order: field.order,
    rows: [field.rows[0]],
  };
  return (phi: number): IAutoMovieLoftSectionPhase =>
    AutoMovieEngineLoftSectionLegacy.phase(basis, phi);
}
