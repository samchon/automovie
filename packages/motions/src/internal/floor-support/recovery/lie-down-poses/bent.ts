import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

/**
 * A floor posture with its trunk bent to the side at the spine and the chest,
 * degrees of abduction: about the forward axis, so a negative bend tips the
 * trunk to the body's left (`AutoMovieEngineHumanoidJointAxes`' default basis). The pelvis
 * stays down while the shoulder comes over the hand leant on.
 */
export function bent(
  posture: IAutoMovieMotionHumanLieDown.IPose,
  side: readonly [number, number],
): IAutoMovieMotionHumanLieDown.IPose {
  const spine: readonly [number, number, number] = posture.joints.spine ?? [
    0, 0, 0,
  ];
  const chest: readonly [number, number, number] = posture.joints.chest ?? [
    0, 0, 0,
  ];
  return {
    ...posture,
    joints: {
      ...posture.joints,
      spine: [spine[0], spine[1] + side[0], spine[2]],
      chest: [chest[0], chest[1] + side[1], chest[2]],
    },
  };
}
