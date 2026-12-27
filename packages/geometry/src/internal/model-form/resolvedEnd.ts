import type {
  IAutoMovieModelAnchor,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The point of an anchor that is already read in the frame of its own part. */
export function resolvedEnd(anchor: IAutoMovieModelAnchor): IAutoMovieVector3 {
  if (anchor.part !== null)
    throw new RangeError("Resolve bar endpoints before constructing their common form");
  return { x: 0, y: 0, z: 0, ...anchor.offset };
}
