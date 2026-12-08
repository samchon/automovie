import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IPrepared as IDiveCrouchedPrepared } from "./dive-crouched/IPrepared";

/**
 * The take-off crouch at a second: the minimum-jerk crouch, the feet rolling
 * onto their toes over its last `TOE_OFF` seconds with the toes bent at their
 * joints so they stay on the floor.
 *
 * Part of `dive.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `crouched`.
 */
export function diveCrouched(
  prepared: IDiveCrouchedPrepared,
): (t: number) => IAutoMovieMotionHumanPosture {
  const { crouch, toeOff, lift, crouchedOn, rolled }: IDiveCrouchedPrepared =
    prepared;
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const rollStart: number = crouch - toeOff;
  return (t: number): IAutoMovieMotionHumanPosture => {
    const ratio: number = share(t / crouch);
    const toe: number = share(Math.max(0, (t - rollStart) / toeOff));
    if (toe <= 0 || (lift.left <= 0 && lift.right <= 0))
      return crouchedOn(ratio);
    const posture: IAutoMovieMotionHumanPosture = crouchedOn(
      ratio,
      rolled({ left: lift.left * toe, right: lift.right * toe }),
    );
    // With the heels up the toes bend at their joints and stay on the floor.
    return {
      ...posture,
      joints: {
        ...posture.joints,
        leftToes: [lift.left * toe, 0, 0],
        rightToes: [lift.right * toe, 0, 0],
      },
    };
  };
}
