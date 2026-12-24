import { AutoMovieGeometryLoftViewReadOperations } from "../../../operations/AutoMovieGeometryLoftViewReadOperations";
import type { IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";

import { phase as basisPhase } from "../engineLoftSectionBasis/phase";
import { phase as nativePhase } from "../engineLoftSectionNative/phase";

import { withSectionReading } from "../withSectionReading";
import { extension } from "./extension";
import type { ILoftSectionBasis } from "../engineLoftSectionBasis/ILoftSectionBasis";
import type {
  IAutoMovieLoftSectionConnectSpanMixed,
} from "../../../geometry/loft/IAutoMovieLoftSectionConnectSpanMixed";
import type { IAutoMovieLoftSectionNative } from "../../../geometry/loft/IAutoMovieLoftSectionNative";
import type { IAutoMovieLoftSectionPhase } from "../../../geometry/loft/IAutoMovieLoftSectionPhase";

const values = AutoMovieGeometryLoftViewReadOperations.values;

/**
 * Read a mixed span's opposite law at a station.
 *
 * It is the bound basis endpoint's quadratic extension or the view source it
 * names.
 */
export function otherPhase(
  span: IAutoMovieLoftSectionConnectSpanMixed,
  station: number,
): IAutoMovieResult<IAutoMovieLoftSectionNative.Reader<IAutoMovieLoftSectionPhase>, IAutoMovieGeometryError, null> {
  if (span.basis.kind === "view")
    return withSectionReading(values(span.basis, station), nativePhase);
  const basis: ILoftSectionBasis.IPrepared = extension(
    span,
    station,
    0,
  );
  return {
    success: true,
    value: (
      phi: number,
    ): IAutoMovieResult<IAutoMovieLoftSectionPhase, IAutoMovieGeometryError, null> =>
      ({ success: true, value: basisPhase(basis, phi) }),
  };
}
