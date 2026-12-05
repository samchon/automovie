import type { IAutoMovieMotionHumanPosture, AutoMovieHumanoidBone } from "@automovie/interface";

import type { IDrape as ILieTogetherDrapeDrape } from "./IDrape";

/**
 * Prepare a posture with the rest's goal and its hand flattened at a ratio:
 * the fingers laid flat as the arm reaches, so the hand lies on the partner
 * as the goal places it (a relaxed hand's curled fingers sank 24 mm into the
 * partner's arm).
 * Parameter drape: The rest.
 * Returns: A reader of the posture with the goal and the blended fingers,
 * from the lying posture and the ratio of the settle.
 */
export function prepareWrite(
  drape: ILieTogetherDrapeDrape,
): (
  posture: IAutoMovieMotionHumanPosture,
  ratio: number,
) => IAutoMovieMotionHumanPosture {
  // The flat hand's finger joints, in the order they are blended.
  const fingers: {
    bone: AutoMovieHumanoidBone;
    to: readonly [number, number, number];
  }[] = (Object.keys(drape.fingers) as AutoMovieHumanoidBone[]).map(
    (
      bone: AutoMovieHumanoidBone,
    ): { bone: AutoMovieHumanoidBone; to: readonly [number, number, number] } => ({
      bone,
      to: drape.fingers[bone]!,
    }),
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ): IAutoMovieMotionHumanPosture => {
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    for (const { bone, to } of fingers) {
      const from: readonly [number, number, number] = posture.joints[
        bone
      ] ?? [0, 0, 0];
      joints[bone] = [
        from[0] + (to[0] - from[0]) * ratio,
        from[1] + (to[1] - from[1]) * ratio,
        from[2] + (to[2] - from[2]) * ratio,
      ];
    }
    return {
      ...posture,
      joints,
      limbs: { ...posture.limbs, [drape.limb]: drape.goal },
    };
  };
}
