import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareHumanLegGoalAt } from "../leg-placement/prepareHumanLegGoalAt";
import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import { prepareHumanCurve } from "../prepared-tracks/prepareHumanCurve";
import { prepareHumanLimbTrack } from "../prepared-tracks/prepareHumanLimbTrack";
import type { IHumanKeyedSupportContact } from "./IHumanKeyedSupportContact";
import type { IPrepareHumanKeyedSupportKey as IKey } from "./IPrepareHumanKeyedSupportKey";

/** Close the leg around a fixed heel or ball as its fitted orientation changes. */
export function prepareHumanKeyedSupportPivot(
  context: IAutoMovieMotionHumanActionContext,
  contact: IHumanKeyedSupportContact,
  keys: readonly IKey[],
  pose: (key: IKey) => IAutoMoviePose,
  bones: (pose: IAutoMoviePose) => IAutoMovieResolvedBones,
): IAutoMovieMotionHumanPreparedLimb {
  const side: AutoMovieHumanSide = contact.window.part === "leftFoot" ? "left" : "right";
  const index: number = AutoMovieEngineBoneIndex[`${side}Foot`];
  const socket = contact.frame.point;
  const fixed = contact.at(contact.start).position;
  const goal = prepareHumanLegGoalAt(context.body, side);
  return {
    ...prepareHumanLimbTrack({
      body: context.body,
      limb: `${side}Leg`,
      start: contact.start,
      end: contact.end,
      command: "AutoMovieMotionHumanBase.support",
      ...(context.work === undefined ? {} : { work: context.work }),
      position: () => prepareHumanCurve({
        type: "vector", keys: [{ type: "stop", time: contact.start, value: fixed }],
      }),
      keys: keys.map((key): IHumanLimbKey => {
        const posed = pose(key);
        const rotation = bones(posed)[index]!.worldRotation;
        const ankle = AutoMovieEngineVector3.subtract(
          fixed, AutoMovieEngineQuaternion.rotateVector(rotation, socket),
        );
        return {
          time: key.time, type: key.type, pose: posed,
          goal: { ...goal(key.posture, ankle, rotation, true), rotation },
        };
      }),
    }),
    pivot: socket,
  };
}
