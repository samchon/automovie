import type { IAutoMovieModelAnchor } from "@automovie/interface";

/**
 * An anchor whose `+Y` lies along an axle toward the model's left and whose
 * `+X` points up: the frame of a wheel's spin or a crank, where a positive
 * travel rolls forward.
 */
export const AXLE: Pick<IAutoMovieModelAnchor, "axes" | "facing"> = {
  axes: "model",
  facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
};
