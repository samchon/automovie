import type { IAutoMovieRigJointBall } from "@automovie/interface";

import type { IHumanJointLimits } from "../humanoid-rom/IHumanJointLimits";
import type { IGirdleLaw } from "./IGirdleLaw";
import { armBall } from "./armBall";
import { shoulderBorder } from "./shoulderBorder";

/**
 * The ball of an upper arm about the hanging arm.
 *
 * The measured border alone holds the directions of the arm, so the ranges of `x` and `y`
 * only span every swing that a ball has. `y` and `twist` rise with the clinical value on the right
 * and against it on the left.
 *
 * @param girdle The girdle that carries the arm, or `null` for one on the chest.
 */
export function shoulderBall(
  side: "left" | "right",
  { twist }: Pick<IHumanJointLimits, "twist">,
  girdle: IGirdleLaw | null,
): IAutoMovieRigJointBall {
  const { axis, side: across } = armBall(side);
  const { min, max } = twist!;
  return {
    type: "ball",
    axis,
    side: across,
    x: { range: { least: -180, most: 180 }, rest: 0 },
    y: { range: { least: -180, most: 180 }, rest: 0 },
    twist: {
      range: side === "right"
        ? { least: min, most: max }
        : { least: 0 - max, most: 0 - min },
      rest: 0,
    },
    border: shoulderBorder(side, girdle),
  };
}
