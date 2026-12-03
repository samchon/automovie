import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  preparePlacePreparedBone,
} from "../../perform/internal/preparePlacePreparedBone";
import {
  prepareReadPreparedRotation,
} from "../../perform/internal/prepareReadPreparedRotation";
import {
  prepareReadPreparedVector,
} from "../../perform/internal/prepareReadPreparedVector";

/** A prepared body bone carried rigidly with the shuffle's root. */
export function prepareShuffleBone(
  context: IAutoMovieMotionHumanActionContext,
  root: IAutoMovieMotionHumanPreparedRoot,
  bone: AutoMovieHumanoidBone,
): (time: number) => IAutoMovieRigidTransform {
  const neutral: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture,
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
  };
  const local: IAutoMovieRigidTransform = preparePlacePreparedBone(context.body, bone)(
    neutral,
  );
  const position: (t: number) => IAutoMovieVector3 = prepareReadPreparedVector(
    root.position,
  );
  const rotation: (t: number) => IAutoMovieQuaternion = prepareReadPreparedRotation(
    root.rotation,
  );
  return (time: number): IAutoMovieRigidTransform =>
    AutoMovieEngineRigidTransform.prepareCompose({
      position: position(time),
      rotation: rotation(time),
    })(local);
}
