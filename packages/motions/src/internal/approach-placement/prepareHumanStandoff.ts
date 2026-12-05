import type {
  IAutoMovieMotionHumanProxemics,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Where to stop: the floor point for the feet's midpoint so the front of the
 * chest is `gap` short of the target along the line from the start.
 * Parameter gap: The gap, metres.
 * Parameter chest: How far the front of the chest stands ahead of the feet's
 * midpoint, metres.
 * Returns: The reader of the feet's midpoint now and the target point, world
 * metres: the stop point on the floor and the heading to face, degrees.
 */
export function prepareHumanStandoff(
  gap: number,
  chest: number,
): (
  from: IAutoMovieVector3,
  target: IAutoMovieVector3,
) => IAutoMovieMotionHumanProxemics.IStopResult {
  const back: number = gap + chest;
  return (
    from: IAutoMovieVector3,
    target: IAutoMovieVector3,
  ): IAutoMovieMotionHumanProxemics.IStopResult => {
    const dx: number = target.x - from.x;
    const dz: number = target.z - from.z;
    const d: number = Math.hypot(dx, dz);
    if (d < 1e-9)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "target",
        value: null,
        reason:
          "An approach needs a target away from where the performer stands",
        fix: "aim the approach at a target that is not where the performer stands",
      });
    return {
      at: {
        x: target.x - (dx / d) * back,
        y: 0,
        z: target.z - (dz / d) * back,
      },
      yaw: (Math.atan2(dx, dz) * 180) / Math.PI,
    };
  };
}
