import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareFrameHumanBone } from "../../compose/prepared/frameHumanBone";
import { preparePlaceHumanBeneath } from "../../compose/prepared/placeHumanBeneath";
import { prepareReadPreparedRotation } from "../../perform/internal/readPreparedRotation";
import { prepareReadPreparedVector } from "../../perform/internal/readPreparedVector";
import type { IHumanLimbBeneath } from "./IHumanLimbBeneath";
import type { IHumanLimbBeneathGoal } from "./IHumanLimbBeneathGoal";
import { prepareHumanFrame } from "./prepareHumanFrame";

/*
 * The goal a part beneath holds a limb at: a limb track's curves read at the
 * second, and its input's frame read as the evaluator reads it, its delay
 * behind; for a posture's goal, where the parts beneath place the limb's end.
 */
export function prepareHumanLimbBeneathGoal(
  context: IAutoMovieMotionHumanActionContext,
  beneath: Omit<IHumanLimbBeneath, "goal">,
): (t: number) => IHumanLimbBeneathGoal {
  const track: IAutoMovieMotionHumanPreparedLimb | undefined = beneath.track;
  if (track === undefined) {
    const effector: AutoMovieHumanoidBone =
      context.body.chains[beneath.limb]!.chain.effector;
    const place: ReturnType<typeof preparePlaceHumanBeneath> =
      preparePlaceHumanBeneath(context);
    const frame: ReturnType<typeof prepareFrameHumanBone> =
      prepareFrameHumanBone(context.body, effector);
    return (t: number): IHumanLimbBeneathGoal => {
      const end: IAutoMovieRigidTransform = frame(place(t));
      return {
        point: end.position,
        rotation: end.rotation,
        world: end.position,
      };
    };
  }
  const position: (t: number) => IAutoMovieVector3 =
    prepareReadPreparedVector(track.position);
  const turn: (t: number) => IAutoMovieQuaternion =
    prepareReadPreparedRotation(track.rotation);
  if (beneath.input === undefined)
    return (t: number): IHumanLimbBeneathGoal => {
      const point: IAutoMovieVector3 = position(t);
      return { point, rotation: turn(t), world: point };
    };
  const at: (t: number) => IAutoMovieRigidTransform = prepareHumanFrame(
    context,
    beneath.input.target,
  )().at;
  const delay: number = beneath.input.delay ?? 0;
  return (t: number): IHumanLimbBeneathGoal => {
    const point: IAutoMovieVector3 = position(t);
    const rotation: IAutoMovieQuaternion = turn(t);
    const frame: IAutoMovieRigidTransform = at(t - delay);
    return {
      point,
      rotation,
      frame,
      world: AutoMovieEngineRigidTransform.preparePoint(frame)(point),
    };
  };
}
