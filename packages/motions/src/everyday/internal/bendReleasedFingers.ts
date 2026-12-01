import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { HumanHand } from "../../posture/internal/HumanHand";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";

/*
 * Extend the knuckles while a wrist near the floor turns the fingers down.
 */
export function bendReleasedFingers(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  to: number,
  weight: (seconds: number) => number,
  floor: number,
  travel: number,
): IAutoMovieMotionHumanPrimitive {
  const handOnly: readonly AutoMovieHumanoidBone[] = [`${side}Hand`];
  const readWrist = preparePoseBones(body, handOnly);
  const fingers: readonly AutoMovieHumanoidBone[] = [
    `${side}IndexProximal`,
    `${side}MiddleProximal`,
    `${side}RingProximal`,
    `${side}LittleProximal`,
  ];
  return {
    channels: [`${side}Hand`],
    reads: ["root", "trunk", `${side}Arm`, `${side}Hand`],
    from: 0,
    to,
    write: (shown, seconds, _before, projection) => {
      const w = weight(seconds);
      const joints = { ...shown.joints };
      if (travel * (1 - w) <= body.measure.hand) {
        const pose = resolveHumanPosture(
          body,
          shown,
          undefined,
          {},
          handOnly,
        ).pose;
        const hand = HumanHand.frame(
          body,
          readWrist(pose),
          side,
          "palm",
          "flat",
        );
        const tilt: number = Math.atan2(
          -hand.forward.y,
          Math.hypot(hand.forward.x, hand.forward.z),
        );
        const clear: number = Math.asin(
          Math.max(0, Math.min(1, (hand.point.y - floor) / body.measure.hand)),
        );
        const extension: number = (Math.max(0, tilt - clear) * 180) / Math.PI;
        if (extension > 0)
          for (const bone of fingers) {
            const original = joints[bone]!;
            const minimum =
              AutoMovieEngineKinematics.getConstraint(
                bone,
                body.bones[AutoMovieEngineBoneIndex[bone]]?.constraint ?? null,
              )?.flexion?.min ?? original[0];
            joints[bone] = [
              Math.max(minimum, original[0] - extension),
              original[1],
              original[2],
            ];
          }
      }
      return { ...shown, joints };
    },
  };
}
