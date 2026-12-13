import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareReadHumanLimbSeed } from "../body-kinematics/prepareReadHumanLimbSeed";
import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import { prepareHumanCurve } from "../prepared-tracks/prepareHumanCurve";
import { prepareHumanLimbTrackResult } from "../prepared-tracks/prepareHumanLimbTrackResult";
import type { IHumanKeyedSupportContact } from "./IHumanKeyedSupportContact";
import type { IPrepareHumanKeyedSupportKey as IKey } from "./IPrepareHumanKeyedSupportKey";

/** Keep a fixed hand on its material site as the fitted trunk moves. */
export function prepareHumanKeyedSupportHand(
  context: IAutoMovieMotionHumanActionContext,
  contact: IHumanKeyedSupportContact,
  keys: readonly IKey[],
  pose: (key: IKey) => IAutoMoviePose,
  bones: (pose: IAutoMoviePose) => IAutoMovieResolvedBones,
): ReturnType<typeof prepareHumanLimbTrackResult> {
  const side: AutoMovieHumanSide = contact.window.part === "leftHand" ? "left" : "right";
  // A grip socket anchors a point, while a planted palm holds its frame.
  // As with a heel pivot, subtract the rotated local offset at playback,
  // not just at the keys where the arm is fitted.
  const grip: boolean = contact.gripSocket === true;
  // A second independent arm fit can choose the opposite elbow swivel
  // on adjacent keys. Keep the arm that the body fit put on this grip.
  const seed: ReturnType<typeof prepareReadHumanLimbSeed> | undefined =
    grip ? prepareReadHumanLimbSeed(context.body, `${side}Arm`) : undefined;
  const anchor: IAutoMovieVector3 = contact.fixed!.position;
  const local: IAutoMovieVector3 = contact.frame.point;
  let first: IAutoMovieResolvedBone | undefined;
  const track: ReturnType<typeof prepareHumanLimbTrackResult> = prepareHumanLimbTrackResult({
    body: context.body,
    limb: `${side}Arm`,
    start: contact.start,
    end: contact.end,
    command: "AutoMovieMotionHumanBase.support",
    ...(context.work === undefined ? {} : { work: context.work }),
    ...(grip ? {
      position: (): IAutoMovieMotionHumanPreparedCurve => prepareHumanCurve({
        type: "vector", keys: [{ type: "stop", time: contact.start, value: anchor }],
      }),
    } : {}),
    keys: keys.map((key: IKey): IHumanLimbKey => {
      const posed: IAutoMoviePose = pose(key);
      const resolved: IAutoMovieResolvedBones = bones(posed);
      const hand: IAutoMovieResolvedBone = resolved[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
      const fitted: ReturnType<NonNullable<typeof seed>> | undefined = seed?.(posed);
      first ??= hand;
      const { worldRotation: rotation }: IAutoMovieResolvedBone = grip ? hand : first;
      return {
        time: key.time,
        type: key.type,
        pose: posed,
        ...(fitted !== undefined && fitted !== null ? { fitted } : grip ? { retainFittedWrist: true } : { fixedWrist: true }),
        goal: {
          point: AutoMovieEngineVector3.subtract(anchor, AutoMovieEngineQuaternion.rotateVector(rotation, local)),
          bend: resolved[AutoMovieEngineBoneIndex[`${side}LowerArm`]]!.worldPosition,
          rotation,
          contact: local,
          reach: "exact",
          planted: true,
        },
      };
    }),
  });
  return grip && track.success ? { ...track, value: { ...track.value, pivot: local } } : track;
}
