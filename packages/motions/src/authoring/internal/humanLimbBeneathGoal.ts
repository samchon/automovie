import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readPreparedRotation } from "../../perform/internal/readPreparedRotation";
import { readPreparedVector } from "../../perform/internal/readPreparedVector";
import { AutoMovieMotionHumanFrame } from "../AutoMovieMotionHumanFrame";
import type { IHumanLimbBeneath } from "./IHumanLimbBeneath";
import type { IHumanLimbBeneathGoal } from "./IHumanLimbBeneathGoal";

/*
 * The goal a limb track beneath holds at a second: its curves read there, and
 * its input's frame read as the evaluator reads it, its delay behind.
 */
export function humanLimbBeneathGoal(
  context: IAutoMovieMotionHumanActionContext,
  beneath: IHumanLimbBeneath,
  seconds: number,
): IHumanLimbBeneathGoal {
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
