import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type {
  IAutoMovieLoftSectionConnectSpanMixed,
} from "../../../geometry/loft/IAutoMovieLoftSectionConnectSpanMixed";
import type { IAutoMovieLoftSectionNative } from "../../../geometry/loft/IAutoMovieLoftSectionNative";
import type { IAutoMovieLoftSectionPhase } from "../../../geometry/loft/IAutoMovieLoftSectionPhase";
import * as AutoMovieGeometryLoftViewReadOperations from "../../../operations/AutoMovieGeometryLoftViewReadOperations";
import { values as boundaryValues } from "../engineLoftSectionBoundary/values";
import { phase } from "../engineLoftSectionNative/phase";
import { withSectionReading } from "../withSectionReading";

const viewValues = AutoMovieGeometryLoftViewReadOperations.values;

/**
 * Read a mixed span's native law at a station.
 *
 * It is the scalar bridge or the view source it names.
 */
export function nativePhase(
  span: IAutoMovieLoftSectionConnectSpanMixed,
  station: number,
): IAutoMovieResult<IAutoMovieLoftSectionNative.Reader<IAutoMovieLoftSectionPhase>, IAutoMovieGeometryError, null> {
  return withSectionReading(
    span.native.kind === "view"
      ? viewValues(span.native, station)
      : boundaryValues(span.native, station),
    phase,
  );
}
