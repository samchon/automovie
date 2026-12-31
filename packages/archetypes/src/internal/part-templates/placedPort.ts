import type { IAutoMoviePartPort } from "@automovie/interface";

import type { IStandingBodies } from "./IStandingBodies";

/** A port that stands at a place of the body that has it. */
export function placedPort({
  accepts,
  fit,
  at,
  turn,
}: IStandingBodies.IPort): IAutoMoviePartPort {
  const xyz: IStandingBodies.Point = at ?? [0, 0, 0];
  return {
    frame: turn !== undefined && "turns" in turn
      ? { type: "turns", xyz, ...turn }
      : turn !== undefined && "out" in turn
        ? { type: "facing", xyz, ...turn }
        : { xyz, xyzw: turn ?? [0, 0, 0, 1] },
    accepts: accepts ?? "support",
    ...(fit !== undefined ? { fit } : {}),
  };
}
