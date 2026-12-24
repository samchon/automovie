import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type {
  IAutoMovieLoftSectionConnectSpanMixed,
} from "../../../geometry/loft/IAutoMovieLoftSectionConnectSpanMixed";
import type { IAutoMovieLoftSectionJet } from "../../../geometry/loft/IAutoMovieLoftSectionJet";
import type { IAutoMovieLoftSectionNative } from "../../../geometry/loft/IAutoMovieLoftSectionNative";
import * as AutoMovieGeometryLoftSectionBoundaryOperations from "../../../operations/AutoMovieGeometryLoftSectionBoundaryOperations";
import * as AutoMovieGeometryLoftViewReadOperations from "../../../operations/AutoMovieGeometryLoftViewReadOperations";
import { jet as sectionJet } from "../engineLoftSectionNative/jet";
import { withSectionReading } from "../withSectionReading";
import type { Owner } from "./Owner";
import type { Weight } from "./Weight";
import { familyJet } from "./familyJet";
import { jetProduct } from "./jetProduct";
import { nativeJet } from "./nativeJet";
import { otherJet } from "./otherJet";
import { weight } from "./types/weight";

const read = AutoMovieGeometryLoftSectionBoundaryOperations.read;
const jets = AutoMovieGeometryLoftViewReadOperations.jets;

/** Compile the full jet of an already admitted section owner. */
export function prepareOwnedSectionJet(
  selected: Owner,
  station: number,
): IAutoMovieResult<IAutoMovieLoftSectionNative.Reader<IAutoMovieLoftSectionJet>, IAutoMovieGeometryError, null> {
  if (selected.kind === "source")
    return withSectionReading(jets(selected.data, station), sectionJet);
  if (selected.kind === "family") return familyJet(selected.field);
  if (selected.span.kind === "native")
    return withSectionReading(read(selected.span.law, station), sectionJet);
  const mixed: IAutoMovieLoftSectionConnectSpanMixed = selected.span;
  const measured: ReturnType<typeof weight> = weight(mixed, station);
  if (!measured.success) return measured;
  const w: Weight = measured.value;
  if (
    w[0] === 0 &&
    mixed.basis.kind === "endpoint" &&
    station === mixed.basis.binding.station
  )
    return familyJet(mixed.basis.field);
  // A weight held at one end, flat, reads that law alone: its station derivatives carry no blend term.
  if (w[1] === 0 && w[2] === 0 && w[3] === 0) return nativeJet(mixed, station);
  const other: ReturnType<typeof otherJet> = otherJet(mixed, station);
  if (!other.success || (w[0] === 0 && w[2] === 0 && w[3] === 0)) return other;
  const native: ReturnType<typeof nativeJet> = nativeJet(mixed, station);
  return withSectionReading(native, (
    on: IAutoMovieLoftSectionNative.Reader<IAutoMovieLoftSectionJet>,
  ) =>
    withSectionReading(other, (
      off: IAutoMovieLoftSectionNative.Reader<IAutoMovieLoftSectionJet>,
    ) => ({
      success: true,
      value: (
        phi: number,
      ): IAutoMovieResult<IAutoMovieLoftSectionJet, IAutoMovieGeometryError, null> =>
        withSectionReading(on(phi), (a: IAutoMovieLoftSectionJet) =>
          withSectionReading(off(phi), (b: IAutoMovieLoftSectionJet) => ({
            success: true,
            value: jetProduct(a, b, w),
          })),
        ),
    })),
  );
}
