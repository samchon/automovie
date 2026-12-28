import type {
  IAutoMovieRigJointBall,
  IAutoMovieRigRange,
} from "@automovie/interface";

import type { IHumanAngleRange } from "../humanoid-rom/IHumanAngleRange";
import type { IHumanJointLimits } from "../humanoid-rom/IHumanJointLimits";
import type { IGirdleLaw } from "./IGirdleLaw";
import { armBall } from "./armBall";
import { readSwingRows } from "./readSwingRows";
import { shoulderBorder } from "./shoulderBorder";

/**
 * The ball of an upper arm about the hanging arm.
 *
 * The measured border holds the directions of the arm. Beside it the ranges of `x` and `y` hold
 * what is stated of this person, and without that they span every swing that a ball has. A stated
 * abduction counts against the trunk, so the ball keeps what the girdle leaves of it. `y` and
 * `twist` rise with the clinical value on the right
 * and against it on the left.
 *
 * @param girdle The girdle that carries the arm, or `null` for one on the chest.
 */
export function shoulderBall(
  side: "left" | "right",
  { twist, stated }: Pick<IHumanJointLimits, "twist" | "stated">,
  girdle: IGirdleLaw | null,
  border?: IAutoMovieRigJointBall.IBorder,
): IAutoMovieRigJointBall {
  const { axis, side: across } = armBall(side);
  const { flexion, abduction } = stated ?? {};
  const sided = ({ min, max }: IHumanAngleRange): IAutoMovieRigRange =>
    side === "right"
      ? { least: min, most: max }
      : { least: 0 - max, most: 0 - min };
  /** The angle beside the girdle at which the arm stands at a raise against the trunk. */
  const beside = (raise: number): number =>
    raise - (girdle
      ? readSwingRows(
          girdle.coupling.rows.map(({ angle, follower }) => ({ angle: angle + follower, follower })),
          raise,
        )
      : 0);
  return {
    type: "ball",
    axis,
    side: across,
    x: {
      range: flexion ? { least: flexion.min, most: flexion.max } : WHOLE,
      rest: 0,
    },
    y: {
      range: abduction
        ? sided({ min: abduction.min, max: beside(abduction.max) })
        : WHOLE,
      rest: 0,
    },
    twist: { range: sided(twist!), rest: 0 },
    border: border ?? shoulderBorder(side, girdle),
  };
}

/** Every swing that a ball has, degrees. */
const WHOLE: IAutoMovieRigRange = { least: -180, most: 180 };
