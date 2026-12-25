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
import { jet } from "../engineLoftSectionNative/jet";
import { withSectionReading } from "../withSectionReading";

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
