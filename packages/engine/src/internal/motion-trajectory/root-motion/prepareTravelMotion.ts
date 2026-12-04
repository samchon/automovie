import type {
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { MOTION_ROOT_IDENTITY_ROTATION } from "./MOTION_ROOT_IDENTITY_ROTATION";
import { MOTION_ROOT_IDENTITY_SCALE } from "./MOTION_ROOT_IDENTITY_SCALE";

/** Bake whole gait cycles with advancing root displacement and continuous seams. */
export function prepareTravelMotion(
  id: string,
  base: IAutoMovieMotion,
  cycles: number,
  velocity: IAutoMovieVector3,
  facing?: IAutoMovieQuaternion,
): IAutoMovieMotion {
  if (cycles < 1) throw new Error("travel cycles must be a positive integer");
  const duration: number = cycles * base.duration;
  if (duration <= 0) throw new Error("travel duration must be positive");

  const keyframes: IAutoMovieKeyframe[] = [];
  for (let c: number = 0; c < cycles; ++c) {
    for (const k of base.keyframes) {
      // drop the duplicate seam keyframe (a later cycle's time:0) so times stay
      // strictly increasing, the prior cycle's final frame covers the pose,
      // but the seam must carry the INCOMING cycle's first-segment easing
      // (sampleMotion eases each segment from its starting keyframe, #1012)
      if (c > 0 && k.time === 0) {
        const seam: IAutoMovieKeyframe = keyframes[keyframes.length - 1]!;
        keyframes[keyframes.length - 1] = {
          ...seam,
          easing: k.easing,
          bezier: k.bezier,
        };
        continue;
      }
      const time: number = c * base.duration + k.time;
      if (
        keyframes.length > 0 &&
        time <= keyframes[keyframes.length - 1]!.time
      )
        throw new Error("travel keyframe times must advance");
      const baseRoot: IAutoMovieTransform | null = k.pose.root;
      // The base root (a bob or sway) lives in the model frame; under a
      // facing turn it must rotate with the body before the world travel is
      // added, or a lateral sway would stay world-axis-aligned (#1012).
      const baseTranslation: IAutoMovieVector3 | undefined =
        facing === undefined || baseRoot === null
          ? baseRoot?.translation
          : AutoMovieEngineQuaternion.rotateVector(
              facing,
              baseRoot.translation,
            );
      const translation: IAutoMovieVector3 = {
        x: (baseTranslation?.x ?? 0) + velocity.x * time,
        y: (baseTranslation?.y ?? 0) + velocity.y * time,
        z: (baseTranslation?.z ?? 0) + velocity.z * time,
      };
      keyframes.push({
        ...k,
        time,
        pose: {
          ...k.pose,
          root: {
            translation,
            rotation:
              facing === undefined
                ? (baseRoot?.rotation ?? { ...MOTION_ROOT_IDENTITY_ROTATION })
                : AutoMovieEngineQuaternion.multiply(
                    facing,
                    baseRoot?.rotation ?? MOTION_ROOT_IDENTITY_ROTATION,
                  ),
            scale: baseRoot?.scale ?? { ...MOTION_ROOT_IDENTITY_SCALE },
          },
        },
      });
    }
  }
  return {
    id,
    skeleton: base.skeleton,
    duration,
    loop: "none",
    keyframes,
    // Travel repeats the base cyclically, so the composite's stride clock is
    // the base's own: carry its cycle, or stamp one from the repeated base (a
    // hand-authored loop clip is still a cycle of its own duration).
    gaitCycle: base.gaitCycle ?? { period: base.duration, phaseAt: 0 },
  };
}
