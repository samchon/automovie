import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPosture,
} from "@automovie/interface";

import { HUMAN_POSTURE_LIMBS } from "../body-kinematics/HUMAN_POSTURE_LIMBS";
import type { IClosedLimbWindow } from "./IClosedLimbWindow";
import type { IOpened } from "./IOpened";

/**
 * Gather closure windows for the posture's limbs from the action's limb tracks
 * and the posture's live follows.
 */
export function prepareClosed(
  motion: IAutoMovieMotionHumanPrepared,
  posture: IAutoMovieMotionHumanPreparedPosture,
): readonly IOpened[] {
  const windows: Partial<Record<AutoMovieMotionHumanChannel, IClosedLimbWindow[]>> = {};
  const limbs: IOpened[] = [];
  for (const limb of HUMAN_POSTURE_LIMBS) {
    if (!posture.channels.includes(limb)) continue;
    const own: IClosedLimbWindow[] = [];
    windows[limb] = own;
    limbs.push({ limb, windows: own });
  }
  if (limbs.length === 0) return limbs;

  for (const track of motion.tracks) {
    if (track.type !== "limb") continue;
    const own: IClosedLimbWindow[] | undefined = windows[track.limb];
    if (
      own !== undefined &&
      track.weight === undefined &&
      track.mask === undefined
    )
      own.push(window(track));
  }
  for (const follow of posture.follows ?? [])
    windows[follow.channel]?.push(window(follow));
  return limbs;

  function window({ start, end }: IClosedLimbWindow): IClosedLimbWindow {
    // A window that runs to the motion's end holds there.
    return { start, end: end >= motion.end ? Infinity : end };
  }
}
