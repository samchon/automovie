import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IAngles } from "./IAngles";
import { prepareFlexed } from "./prepareFlexed";

/**
 * Bows a posture: each joint of `BOW` flexed by a share of the flexion its
 * range leaves.
 */
export function duckPrepareBowed(
  posture: IAutoMovieMotionHumanPosture,
): (share: number) => IAutoMovieMotionHumanPosture {
  const spine: (share: number) => IAngles = prepareFlexed(
    "spine",
    posture.joints.spine,
  );
  const chest: (share: number) => IAngles = prepareFlexed(
    "chest",
    posture.joints.chest,
  );
  const upperChest: (share: number) => IAngles = prepareFlexed(
    "upperChest",
    posture.joints.upperChest,
  );
  const neck: (share: number) => IAngles = prepareFlexed(
    "neck",
    posture.joints.neck,
  );
  const head: (share: number) => IAngles = prepareFlexed(
    "head",
    posture.joints.head,
  );
  return (share: number): IAutoMovieMotionHumanPosture => ({
    ...posture,
    joints: {
      ...posture.joints,
      spine: spine(share),
      chest: chest(share),
      upperChest: upperChest(share),
      neck: neck(share),
      head: head(share),
    },
  });
}
