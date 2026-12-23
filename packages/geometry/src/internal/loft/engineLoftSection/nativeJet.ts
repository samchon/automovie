import { AutoMovieGeometryLoftSectionBoundaryOperations } from "../../../operations/AutoMovieGeometryLoftSectionBoundaryOperations";
import { AutoMovieGeometryLoftViewReadOperations } from "../../../operations/AutoMovieGeometryLoftViewReadOperations";
import type {
  IAutoMovieGeometryError,
  IAutoMovieLoftSectionJet,
  IAutoMovieResult,
} from "@automovie/interface";

import { jet } from "../engineLoftSectionNative/jet";

import { withSectionReading } from "../withSectionReading";
import type {
  IAutoMovieLoftSectionConnectSpanMixed,
} from "../../../geometry/loft/IAutoMovieLoftSectionConnectSpanMixed";
import type { IAutoMovieLoftSectionNative } from "../../../geometry/loft/IAutoMovieLoftSectionNative";

const read = AutoMovieGeometryLoftSectionBoundaryOperations.read;
const jets = AutoMovieGeometryLoftViewReadOperations.jets;

/** Read a mixed span's native law jets at a station. */
export function nativeJet(
  span: IAutoMovieLoftSectionConnectSpanMixed,
  station: number,
): IAutoMovieResult<IAutoMovieLoftSectionNative.Reader<IAutoMovieLoftSectionJet>, IAutoMovieGeometryError, null> {
  return withSectionReading(
    span.native.kind === "view"
      ? jets(span.native, station)
      : read(span.native, station),
    jet,
  );
}
