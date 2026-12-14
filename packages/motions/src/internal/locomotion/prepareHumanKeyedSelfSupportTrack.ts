import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareReadHumanLimbSeed } from "../body-kinematics/prepareReadHumanLimbSeed";
import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import { prepareHumanCurve } from "../prepared-tracks/prepareHumanCurve";
import { prepareHumanLimbTrackResult } from "../prepared-tracks/prepareHumanLimbTrackResult";
import { ZERO } from "../reference-frames/ZERO";
import type { IHumanKeyedSelfSupport } from "./IHumanKeyedSelfSupport";
import type { IPrepareHumanKeyedSupportKey as IKey } from "./IPrepareHumanKeyedSupportKey";

/** Hold the admitted point in its live bone frame during playback. */
export function prepareHumanKeyedSelfSupportTrack(
  context: IAutoMovieMotionHumanActionContext,
  contact: IHumanKeyedSelfSupport,
  keys: readonly IKey[],
  pose: (key: IKey) => IAutoMoviePose,
  frames: (pose: IAutoMoviePose) => IAutoMovieResolvedBones,
): ReturnType<typeof prepareHumanLimbTrackResult> {
  const { limb, on, target, start, end } = contact;
  const hand = limb.endsWith("Arm");
  const side: AutoMovieHumanSide = limb.startsWith("left") ? "left" : "right";
  const joint = AutoMovieCoreBoneIndex[`${side}${hand ? "LowerArm" : "LowerLeg"}`];
  const pivot = target.point ?? ZERO;
  const seed: ReturnType<typeof prepareReadHumanLimbSeed> | undefined = hand
    ? prepareReadHumanLimbSeed(context.body, limb)
    : undefined;
  const track: ReturnType<typeof prepareHumanLimbTrackResult> = prepareHumanLimbTrackResult({
      body: context.body,
      limb,
      start,
      end,
      command: "AutoMovieMotionHumanBase.support",
      ...(context.work === undefined ? {} : { work: context.work }),
      position: () => prepareHumanCurve({
        type: "vector",
        keys: [{ type: "stop", time: start, value: target.goal }],
      }),
      keys: keys.map((key: IKey): IHumanLimbKey => {
        const posed = pose(key);
        const bones = frames(posed);
        const supporting = bones[AutoMovieCoreBoneIndex[on]]!;
        const effector = bones[AutoMovieCoreBoneIndex[target.bone]]!;
        const frame = {
          position: supporting.worldPosition,
          rotation: supporting.worldRotation,
        };
        const relative = AutoMovieCoreRigidTransform.prepareRelative(frame)({
          position: effector.worldPosition,
          rotation: effector.worldRotation,
        }).rotation;
        const normal = target.normal;
        const rotation = normal === undefined ? relative : AutoMovieCoreQuaternion.multiply(
          AutoMovieCoreMath.rotationBetween(
            AutoMovieCoreQuaternion.rotateVector(relative, normal.local),
            normal.world,
          ),
          relative,
        );
        const fitted: ReturnType<NonNullable<typeof seed>> | undefined = seed?.(posed);
        return {
          type: key.type,
          time: key.time,
          pose: posed,
          frame,
          ...(hand
            ? fitted !== undefined && fitted !== null
              ? { fitted }
              : { fixedWrist: true }
            : {}),
          goal: {
            point: AutoMovieCoreVector3.subtract(
              target.goal,
              AutoMovieCoreQuaternion.rotateVector(rotation, pivot),
            ),
            bend: AutoMovieCoreRigidTransform.prepareLocalPoint(frame)(bones[joint]!.worldPosition),
            rotation,
            reach: "exact",
            planted: true,
          },
        };
      }),
  });
  return track.success
    ? { ...track, value: { ...track.value, on, pivot } }
    : track;
}
