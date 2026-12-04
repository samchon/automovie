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
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";

/*
 * Extend the knuckles while a wrist near the floor turns the fingers down.
 */
export function prepareBendReleasedFingers(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  end: number,
  weight: (t: number) => number,
  floor: number,
  travel: number,
): IAutoMovieMotionHumanPrimitive {
  const handOnly: readonly AutoMovieHumanoidBone[] = [`${side}Hand`];
  const readWrist = preparePoseBones(body, handOnly);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, handOnly);
  const frame: ReturnType<typeof HumanHand.prepareFrame> =
    HumanHand.prepareFrame(body, side, "palm", "flat");
  // Each finger's knuckle with its least flexion, where the rig gives one.
  const fingers: { bone: AutoMovieHumanoidBone; minimum: number | undefined }[] =
    (
      [
        `${side}IndexProximal`,
        `${side}MiddleProximal`,
        `${side}RingProximal`,
        `${side}LittleProximal`,
      ] as const
    ).map((bone: AutoMovieHumanoidBone) => ({
      bone,
      minimum: AutoMovieEngineKinematics.getConstraint(
        bone,
        body.bones[AutoMovieEngineBoneIndex[bone]]?.constraint ?? null,
      )?.flexion?.min,
    }));
  return {
    channels: [`${side}Hand`],
    reads: ["root", "trunk", `${side}Arm`, `${side}Hand`],
    start: 0,
    end: end,
    write: (shown, t, _before) => {
      const w = weight(t);
      const joints = { ...shown.joints };
      if (travel * (1 - w) <= body.measure.hand) {
        const pose = resolve(shown).pose;
        const hand = frame(readWrist(pose));
        const tilt: number = Math.atan2(
          -hand.forward.y,
          Math.hypot(hand.forward.x, hand.forward.z),
        );
        const clear: number = Math.asin(
          Math.max(0, Math.min(1, (hand.point.y - floor) / body.measure.hand)),
        );
        const extension: number = (Math.max(0, tilt - clear) * 180) / Math.PI;
        if (extension > 0)
          for (const { bone, minimum: least } of fingers) {
            const original = joints[bone]!;
            const minimum = least ?? original[0];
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
