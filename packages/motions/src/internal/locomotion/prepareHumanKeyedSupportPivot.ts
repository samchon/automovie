import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanLegGoalAt } from "../leg-placement/prepareHumanLegGoalAt";
import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import { prepareHumanCurve } from "../prepared-tracks/prepareHumanCurve";
import { prepareHumanLimbTrackResult } from "../prepared-tracks/prepareHumanLimbTrackResult";
import type { IHumanKeyedSupportContact } from "./IHumanKeyedSupportContact";
import type { IPrepareHumanKeyedSupportKey as IKey } from "./IPrepareHumanKeyedSupportKey";

/**
 * Close the leg around a fixed heel, ball or toe as its fitted orientation
 * changes. Toes that bear rest flat, so the foot turns about their joint.
 */
export function prepareHumanKeyedSupportPivot(
  context: IAutoMovieMotionHumanActionContext,
  contact: IHumanKeyedSupportContact,
  keys: readonly IKey[],
  pose: (key: IKey) => IAutoMoviePose,
  bones: (pose: IAutoMoviePose) => IAutoMovieResolvedBones,
): ReturnType<typeof prepareHumanLimbTrackResult> {
  const side: AutoMovieHumanSide = contact.window.part === "leftFoot"
    ? "left"
    : "right";
  const index: number = AutoMovieCoreBoneIndex[`${side}Foot`];
  const toes: boolean = contact.frame.bone !== `${side}Foot`;
  const opening: IAutoMovieResolvedBones | undefined = toes
    ? bones(pose(keys[0]!))
    : undefined;
  const fixed: IAutoMovieVector3 = opening === undefined
    ? contact.fixed!.position
    : opening[AutoMovieCoreBoneIndex[`${side}Toes`]]!.worldPosition;
  const socket: IAutoMovieVector3 = opening === undefined
    ? contact.frame.point
    : AutoMovieCoreQuaternion.rotateVector(
        AutoMovieCoreQuaternion.inverse(opening[index]!.worldRotation),
        AutoMovieCoreVector3.subtract(fixed, opening[index]!.worldPosition),
      );
  const goal = prepareHumanLegGoalAt(context.body, side);
  const track: ReturnType<typeof prepareHumanLimbTrackResult> = prepareHumanLimbTrackResult(
    {
      body: context.body,
      limb: `${side}Leg`,
      start: contact.start,
      end: contact.end,
      command: "AutoMovieMotionHumanBase.support",
      ...(context.work === undefined ? {} : { work: context.work }),
      position: () =>
        prepareHumanCurve({
          type: "vector",
          keys: [{ type: "stop", time: contact.start, value: fixed }],
        }),
      keys: keys.map((key): IHumanLimbKey => {
        const posed = pose(key);
        const rotation = bones(posed)[index]!.worldRotation;
        const ankle = AutoMovieCoreVector3.subtract(
          fixed,
          AutoMovieCoreQuaternion.rotateVector(rotation, socket),
        );
        return {
          time: key.time,
          type: key.type,
          pose: posed,
          goal: { ...goal(key.posture, ankle, rotation, true), rotation },
        };
      }),
    },
  );
  return track.success
    ? { ...track, value: { ...track.value, pivot: socket } }
    : track;
}
