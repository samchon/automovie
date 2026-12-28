import type {
  IAutoMovieGeometry,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { partSpans } from "./partSpans";

/** How far a part reaches along one direction. */
export function partSpan(
  geometry: IAutoMovieGeometry, frame: IAutoMovieTransform, direction: IAutoMovieVector3,
): [number, number] {
  return partSpans(geometry, frame, [direction])[0]!;
}
