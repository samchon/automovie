import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanOperateDrive,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { contactFrame as operateDriveContactFrame } from "./contactFrame";
import { surface as operateDriveSurface } from "./surface";

/** The rigid contact frame used by both a moving drive and a fixed garment. */
export function place(
  frame: IAutoMovieRigidTransform,
  affordance: IAutoMovieAffordance,
): IAutoMovieMotionHumanOperateDrive.IPlace {
  return operateDriveSurface(operateDriveContactFrame(frame, affordance));
}
