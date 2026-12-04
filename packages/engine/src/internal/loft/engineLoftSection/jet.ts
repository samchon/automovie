import type { IAutoMovieLoftChain, IAutoMovieLoftSectionConnectSpanMixed, IAutoMovieLoftSectionJet, IAutoMovieLoftSectionLegacy } from "@automovie/interface";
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
import { admit } from "./admit";

export function jet(
  chain: IAutoMovieLoftChain,
  station: number,
): ((phi: number) => IAutoMovieLoftSectionJet) | null {
  if (!present(chain)) return null;
  const selected: Owner | null = owner(chain, station);
  if (selected === null) return null;
  if (selected.kind === "source")
    return AutoMovieEngineLoftSectionNative.jet(
      admitted(AutoMovieEngineLoftViewRead.jets(selected.data, station)),
    );
  if (selected.kind === "family") return familyJet(selected.field);
  if (selected.span.kind === "native")
    return AutoMovieEngineLoftSectionNative.jet(
      admitted(
        AutoMovieEngineLoftSectionBoundary.read(selected.span.law, station),
      ),
    );
  const mixed: IAutoMovieLoftSectionConnectSpanMixed = selected.span;
  const w: Weight = weight(mixed, station);
  if (
    w[0] === 0 &&
    mixed.basis.kind === "endpoint" &&
    station === mixed.basis.binding.station
  )
    return familyJet(mixed.basis.field);
  // A weight held at one end, flat, reads that law alone: its station derivatives carry no blend term.
  if (w[1] === 0 && w[2] === 0 && w[3] === 0)
    return nativeJet(mixed, station);
  const other: (phi: number) => IAutoMovieLoftSectionJet = otherJet(
    mixed,
    station,
  );
  if (w[0] === 0 && w[2] === 0 && w[3] === 0) return other;
  const native: (phi: number) => IAutoMovieLoftSectionJet = nativeJet(
    mixed,
    station,
  );
  return (phi: number): IAutoMovieLoftSectionJet =>
    product(native(phi), other(phi), w);
}

/*
 * The native law's station jets, as `nativePhase` reads its values.
 */
function nativeJet(
  span: IAutoMovieLoftSectionConnectSpanMixed,
  station: number,
): (phi: number) => IAutoMovieLoftSectionJet {
  return AutoMovieEngineLoftSectionNative.jet(
    admitted(
      span.native.kind === "view"
        ? AutoMovieEngineLoftViewRead.jets(span.native, station)
        : AutoMovieEngineLoftSectionBoundary.read(span.native, station),
    ),
  );
}

/*
 * The opposite law's station jets, as `otherPhase` reads its values.
 */
function otherJet(
  span: IAutoMovieLoftSectionConnectSpanMixed,
  station: number,
): (phi: number) => IAutoMovieLoftSectionJet {
  if (span.basis.kind === "view")
    return AutoMovieEngineLoftSectionNative.jet(
      admitted(AutoMovieEngineLoftViewRead.jets(span.basis, station)),
    );
  const basis: IAutoMovieLoftSectionLegacy.IPrepared = extension(
    span,
    station,
    2,
  );
  return (phi: number): IAutoMovieLoftSectionJet =>
    AutoMovieEngineLoftSectionLegacy.jet(basis, phi);
}

/*
 * Exact retained source2 owns an endpoint's complete local jet.
 */
function familyJet(field: Family): (phi: number) => IAutoMovieLoftSectionJet {
  if (field.kind === "native")
    return AutoMovieEngineLoftSectionNative.jet(field.inputs);
  const basis: IAutoMovieLoftSectionLegacy.IPrepared = {
    kind: "jet",
    order: field.order,
    rows: field.rows,
  };
  return (phi: number): IAutoMovieLoftSectionJet =>
    AutoMovieEngineLoftSectionLegacy.jet(basis, phi);
}

/*
 * The whole-field product closes with total2, without source3/4.
 */
function product(
  a: IAutoMovieLoftSectionJet,
  b: IAutoMovieLoftSectionJet,
  w: Weight,
): IAutoMovieLoftSectionJet {
  const out: IAutoMovieLoftSectionJet = {
    ...phaseProduct(a, b, w),
    s: [0, 0],
    ss: [0, 0],
    st: [0, 0],
  };
  for (let q: number = 0; q < 2; q++) {
    out.s[q] = w[0] * a.s[q]! + w[1] * b.s[q]! + w[2] * (a.p[q]! - b.p[q]!);
    out.ss[q] =
      w[0] * a.ss[q]! +
      w[1] * b.ss[q]! +
      2 * w[2] * (a.s[q]! - b.s[q]!) +
      w[3] * (a.p[q]! - b.p[q]!);
    out.st[q] = w[0] * a.st[q]! + w[1] * b.st[q]! + w[2] * (a.t[q]! - b.t[q]!);
  }
  return admit(out);
}
