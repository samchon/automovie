import { AutoMovieGeometryLoftViewReadOperations } from "../../../operations/AutoMovieGeometryLoftViewReadOperations";
import type {
  IAutoMovieGeometryError,
  IAutoMovieLoftSectionConnectSpanMixed,
  IAutoMovieLoftSectionNative,
  IAutoMovieLoftSectionPhase,
  IAutoMovieResult,
} from "@automovie/interface";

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
