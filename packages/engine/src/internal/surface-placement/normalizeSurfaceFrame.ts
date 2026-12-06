import type { IAutoMovieSurfaceFrame, IAutoMovieSweepFrame, IAutoMovieVector3 } from "@automovie/interface";
import { cross } from "../vectors/vector3/cross";
import { length } from "../vectors/vector3/length";
import { normalize } from "../vectors/vector3/normalize";

export function normalizeSurfaceFrame(
  frame: IAutoMovieSurfaceFrame,
): IAutoMovieSweepFrame {
  const normal: IAutoMovieVector3 = normalize(
    frame.normal,
  );
  const candidate: IAutoMovieVector3 = normalize(
    frame.forward,
  );
  const side: IAutoMovieVector3 = normalize(
    cross(normal, candidate),
  );
  if (
    length(normal) === 0 ||
    length(side) === 0
  )
    throw new Error("Surface frame requires nonzero independent directions.");

  return {
    origin: { ...frame.origin },
    x: normalize(
      cross(side, normal),
    ),
    y: side,
    normal,
  };
}
