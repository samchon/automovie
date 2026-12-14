import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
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
  const side: AutoMovieHumanSide = contact.window.part === "leftHand"
    ? "left"
    : "right";
  // A grip socket anchors a point, while a planted palm holds its frame.
  // As with a heel pivot, subtract the rotated local offset at playback,
  // not just at the keys where the arm is fitted. When a planted palm's
  // body-fitted orientation pivots about the support normal across keys
  // (e.g., crouch-to-plank transfer), retain each key's fitted flat palm
  // rotation and pivot about the fixed anchor so the palm never slips and
  // the wrist stays inside anatomical ROM.
  const grip: boolean = contact.gripSocket === true;
  const anchor: IAutoMovieVector3 = contact.fixed!.position;
  const local: IAutoMovieVector3 = contact.frame.point;
  const entries = keys.map((key: IKey) => {
    const posed: IAutoMoviePose = pose(key);
    const resolved: IAutoMovieResolvedBones = bones(posed);
    const hand: IAutoMovieResolvedBone = resolved[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
    return { key, posed, resolved, hand };
  });
  const first: IAutoMovieResolvedBone | undefined = entries[0]?.hand;
  const pivotPalm: boolean =
    grip ||
    (first !== undefined &&
      entries.some(
        ({ hand }): boolean =>
          AutoMovieEngineQuaternion.angle(first.worldRotation, hand.worldRotation) >
          AutoMovieEngineFilmTolerance.SITE_ATTITUDE * AutoMovieEngineQuaternion.DEG2RAD,
      ));
  // A second independent arm fit can choose the opposite elbow swivel
  // on adjacent keys. Keep the arm that the body fit put on this contact.
  const seed: ReturnType<typeof prepareReadHumanLimbSeed> | undefined =
    pivotPalm
      ? prepareReadHumanLimbSeed(context.body, `${side}Arm`)
      : undefined;
  const track: ReturnType<typeof prepareHumanLimbTrackResult> = prepareHumanLimbTrackResult({
    body: context.body,
    limb: `${side}Arm`,
    start: contact.start,
    end: contact.end,
    command: "AutoMovieMotionHumanBase.support",
    ...(context.work === undefined ? {} : { work: context.work }),
    ...(pivotPalm ? {
      position: (): IAutoMovieMotionHumanPreparedCurve => prepareHumanCurve({
        type: "vector", keys: [{ type: "stop", time: contact.start, value: anchor }],
      }),
    } : {}),
    keys: entries.map(({ key, posed, resolved, hand }): IHumanLimbKey => {
      const fitted: ReturnType<NonNullable<typeof seed>> | undefined = seed?.(posed);
      const { worldRotation: rotation }: IAutoMovieResolvedBone = pivotPalm ? hand : first!;
      return {
        time: key.time,
        type: key.type,
        pose: posed,
        ...(fitted !== undefined && fitted !== null ? { fitted } : pivotPalm ? { retainFittedWrist: true } : { fixedWrist: true }),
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
  return pivotPalm && track.success
    ? { ...track, value: { ...track.value, pivot: local } }
    : track;
}
