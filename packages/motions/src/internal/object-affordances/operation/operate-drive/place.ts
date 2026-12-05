import type { IAutoMovieRigidTransform, IAutoMovieAffordance, IAutoMovieMotionHumanOperateDrive } from "@automovie/interface";

import { surface as operateDriveSurface } from "./surface";
import { contactFrame as operateDriveContactFrame } from "./contactFrame";

/** The rigid contact frame used by both a moving drive and a fixed garment. */
export function place(
  frame: IAutoMovieRigidTransform,
  affordance: IAutoMovieAffordance,
): IAutoMovieMotionHumanOperateDrive.IPlace {
  return operateDriveSurface(operateDriveContactFrame(frame, affordance));
}
