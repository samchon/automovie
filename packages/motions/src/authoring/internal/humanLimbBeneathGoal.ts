import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { frameHumanBone } from "../../compose/prepared/frameHumanBone";
import { placeHumanBeneath } from "../../compose/prepared/placeHumanBeneath";
import { readPreparedRotation } from "../../perform/internal/readPreparedRotation";
import { readPreparedVector } from "../../perform/internal/readPreparedVector";
import { AutoMovieMotionHumanFrame } from "../AutoMovieMotionHumanFrame";
import type { IHumanLimbBeneath } from "./IHumanLimbBeneath";
import type { IHumanLimbBeneathGoal } from "./IHumanLimbBeneathGoal";

/*
 * The goal a part beneath holds a limb at, at a second: a limb track's curves
 * read there, and its input's frame read as the evaluator reads it, its delay
 * behind; for a posture's goal, where the parts beneath place the limb's end.
 */
export function humanLimbBeneathGoal(
  context: IAutoMovieMotionHumanActionContext,
  beneath: IHumanLimbBeneath,
  seconds: number,
): IHumanLimbBeneathGoal {
  if (beneath.track === undefined) {
    const end: IAutoMovieRigidTransform = frameHumanBone(
      placeHumanBeneath(context, seconds),
      context.body.chains[beneath.limb]!.chain.effector,
    );
    return {
      point: end.position,
      rotation: end.rotation,
      world: end.position,
    };
  }
  const point: IAutoMovieVector3 = readPreparedVector(
    beneath.track.position,
    seconds,
  );
  const rotation: IAutoMovieQuaternion = readPreparedRotation(
    beneath.track.rotation,
    seconds,
  );
  if (beneath.input === undefined) return { point, rotation, world: point };
  const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(context, {
    target: beneath.input.target,
    seconds: seconds - (beneath.input.delay ?? 0),
  });
  return {
    point,
    rotation,
    frame,
    world: AutoMovieEngineRigidTransform.point(frame, point),
  };
}
