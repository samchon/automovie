import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { frameHumanBone } from "../../compose/prepared/frameHumanBone";
import { placeHumanBeneath } from "../../compose/prepared/placeHumanBeneath";
import { readPreparedRotation } from "../../perform/internal/readPreparedRotation";
import { readPreparedVector } from "../../perform/internal/readPreparedVector";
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
    return (t: number): IHumanLimbBeneathGoal => {
      const end: IAutoMovieRigidTransform = frameHumanBone(
        placeHumanBeneath(context, t),
        effector,
      );
      return {
        point: end.position,
        rotation: end.rotation,
        world: end.position,
      };
    };
  }
  if (beneath.input === undefined)
    return (t: number): IHumanLimbBeneathGoal => {
      const point: IAutoMovieVector3 = readPreparedVector(track.position, t);
      return {
        point,
        rotation: readPreparedRotation(track.rotation, t),
        world: point,
      };
    };
  const at: (t: number) => IAutoMovieRigidTransform = prepareHumanFrame(
    context,
    beneath.input.target,
  )().at;
  const delay: number = beneath.input.delay ?? 0;
  return (t: number): IHumanLimbBeneathGoal => {
    const point: IAutoMovieVector3 = readPreparedVector(track.position, t);
    const rotation: IAutoMovieQuaternion = readPreparedRotation(
      track.rotation,
      t,
    );
    const frame: IAutoMovieRigidTransform = at(t - delay);
    return {
      point,
      rotation,
      frame,
      world: AutoMovieEngineRigidTransform.point(frame, point),
    };
  };
}
