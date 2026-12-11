import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import { prepareHumanLimbTrack } from "../prepared-tracks/prepareHumanLimbTrack";
import type { IHumanKeyedSupportContact } from "./IHumanKeyedSupportContact";
import type { IPrepareHumanKeyedSupportKey as IKey } from "./IPrepareHumanKeyedSupportKey";

/** Keep the fitted palm on its material point while the keyed trunk turns. */
export function prepareHumanKeyedSupportPalm(
  context: IAutoMovieMotionHumanActionContext,
  contact: IHumanKeyedSupportContact,
  keys: readonly IKey[],
  pose: (key: IKey) => IAutoMoviePose,
  bones: (pose: IAutoMoviePose) => IAutoMovieResolvedBones,
): IAutoMovieMotionHumanPreparedLimb {
  const side: AutoMovieHumanSide = contact.window.part === "leftHand" ? "left" : "right";
  const fitted = keys.map((key) => {
    const posed: IAutoMoviePose = pose(key);
    return { key, posed, bones: bones(posed) };
  });
  const hand: IAutoMovieResolvedBone =
    fitted[0]!.bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
  const local: IAutoMovieVector3 = contact.frame.point;
  const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    contact.at(contact.start).position,
    AutoMovieEngineQuaternion.rotateVector(hand.worldRotation, local),
  );
  return prepareHumanLimbTrack({
    body: context.body,
    limb: `${side}Arm`,
    start: contact.start,
    end: contact.end,
    command: "AutoMovieMotionHumanBase.support",
    ...(context.work === undefined ? {} : { work: context.work }),
    keys: fitted.map(({ key, posed, bones: resolved }): IHumanLimbKey => ({
      time: key.time,
      type: key.type,
      pose: posed,
      fixedWrist: true,
      goal: {
        point: wrist,
        bend: resolved[AutoMovieEngineBoneIndex[`${side}LowerArm`]]!.worldPosition,
        rotation: hand.worldRotation,
        contact: local,
        reach: "exact",
        planted: true,
      },
    })),
  });
}
