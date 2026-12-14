import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { Local } from "./Local";
import { prepareHumanGroundFrame } from "./prepareHumanGroundFrame";

export function prepareLocal(
  motion: IAutoMovieMotionHumanAuditMotion,
  support: IAutoMovieMotionHumanContactWindow.ISupport,
): Local {
  if (support.kind === "ground" && support.frame !== undefined) {
    const fromWorld: (point: IAutoMovieVector3) => IAutoMovieVector3 =
      AutoMovieCoreRigidTransform.prepareLocalPoint(
        prepareHumanGroundFrame(support),
      );
    return (_: number, point: IAutoMovieVector3): IAutoMovieVector3 => fromWorld(
      point,
    );
  }
  if (support.kind === "ground" || motion.support === undefined)
    return (_: number, point: IAutoMovieVector3): IAutoMovieVector3 => point;
  const read: (t: number) => IAutoMovieRigidTransform =
    motion.support(support);
  return (t: number, point: IAutoMovieVector3): IAutoMovieVector3 => {
    const frame: IAutoMovieRigidTransform = read(t);
    return AutoMovieCoreQuaternion.rotateVector(
      AutoMovieCoreQuaternion.inverse(frame.rotation),
      AutoMovieCoreVector3.subtract(point, frame.position),
    );
  };
}
