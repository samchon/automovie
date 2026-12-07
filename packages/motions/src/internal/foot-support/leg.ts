import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import { prepareHumanLimbTrack } from "../prepared-tracks/prepareHumanLimbTrack";
import type { IFramed } from "./IFramed";
import type { IKey } from "./IKey";
import type { IWindow } from "./IWindow";

/**
 * A leg on its foot, fitted at each key of the settle.
 */
export function leg(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  keys: readonly IKey[],
  window: IWindow,
  frame: IAutoMovieRigidTransform | undefined,
): IAutoMovieMotionHumanPreparedTrack {
  const left: boolean = side === "left";
  const framed: IFramed | undefined =
    frame === undefined
      ? undefined
      : {
          frame,
          local: AutoMovieEngineRigidTransform.prepareLocalPoint(frame),
          inverse: AutoMovieEngineQuaternion.inverse(frame.rotation),
        };
  return prepareHumanLimbTrack({
    ...window,
    body: context.body,
    limb: left ? "leftLeg" : "rightLeg",
    command: "AutoMovieMotionHumanBase.stand",
    ...(context.work === undefined ? {} : { work: context.work }),
    keys: keys.map((key: IKey): IHumanLimbKey => {
      const { leftLeg, rightLeg } = key.posture.limbs;
      const goal: IAutoMovieHumanLimbGoal = (left ? leftLeg : rightLeg)!;
      const rotation: IAutoMovieRigidTransform["rotation"] = goal.rotation!;
      return {
        type: key.type,
        time: key.time,
        pose: key.pose,
        ...(framed === undefined
          ? { goal: { ...goal, rotation } }
          : {
              frame: framed.frame,
              goal: {
                ...goal,
                point: framed.local(goal.point),
                rotation: AutoMovieEngineQuaternion.multiply(
                  framed.inverse,
                  rotation,
                ),
                bend: framed.local(goal.bend!),
              },
            }),
      };
    }),
  });
}
