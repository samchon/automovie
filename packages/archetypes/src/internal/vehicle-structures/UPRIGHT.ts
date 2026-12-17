import type { IAutoMovieModelAnchor } from "@automovie/interface";

/**
 * An anchor oriented as the model stands, `+Y` up and `+X` to its left, on a
 * part whose own axes lie otherwise, such as an axle.
 */
export const UPRIGHT: Pick<IAutoMovieModelAnchor, "axes" | "facing"> = {
  axes: "model",
  facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
};
