import type { IAutoMoviePartPort } from "@automovie/interface";

import type { IStandingBodies } from "./IStandingBodies";

/** A port that stands at a place of the body that has it. */
export function placedPort({
  accepts,
  fit,
  at,
  turn,
}: IStandingBodies.IPort): IAutoMoviePartPort {
  return {
    frame: { xyz: at ?? [0, 0, 0], xyzw: turn ?? [0, 0, 0, 1] },
    accepts: accepts ?? "support",
    ...(fit !== undefined ? { fit } : {}),
  };
}
