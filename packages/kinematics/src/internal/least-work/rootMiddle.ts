import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rootStretch } from "./rootStretch";

/** Where a root is half way through an interval, or why that is not known. */
export function rootMiddle(
  staging: IAutoMovieResolvedStaging,
  pieces: IAutoMovieResolvedPieces | undefined,
  body: number,
  interval: IAutoMovieMotionInterval,
): IAutoMovieVector3 | string {
  const root = rootStretch(staging, pieces, body, interval);
  if (typeof root === "string") return root;
  const { coefficients, seconds } = root.place;
  const read = (c: number): number => AutoMovieGeometryCubicPieceOperations.cubicValue(
    coefficients,
    4 * c,
    seconds / 2,
  );
  return { x: read(0), y: read(1), z: read(2) };
}
