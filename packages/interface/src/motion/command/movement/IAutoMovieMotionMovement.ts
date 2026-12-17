import type { IAutoMovieMotionMovementClothFollow } from "./IAutoMovieMotionMovementClothFollow";
import type { IAutoMovieMotionMovementEntity } from "./IAutoMovieMotionMovementEntity";
import type { IAutoMovieMotionMovementFluid } from "./IAutoMovieMotionMovementFluid";
import type { IAutoMovieMotionMovementGroup } from "./IAutoMovieMotionMovementGroup";
import type { IAutoMovieMotionMovementLegged } from "./IAutoMovieMotionMovementLegged";
import type { IAutoMovieMotionMovementLeggedPose } from "./IAutoMovieMotionMovementLeggedPose";
import type { IAutoMovieMotionMovementLine } from "./IAutoMovieMotionMovementLine";
import type { IAutoMovieMotionMovementMate } from "./IAutoMovieMotionMovementMate";
import type { IAutoMovieMotionMovementRigid } from "./IAutoMovieMotionMovementRigid";
import type { IAutoMovieMotionMovementSurface } from "./IAutoMovieMotionMovementSurface";
import type { IAutoMovieMotionMovementVehicle } from "./IAutoMovieMotionMovementVehicle";

/**
 * The movement of something other than a person, as plain data. A movement
 * that starts from another names it, and one object named twice is one movement.
 */
export type IAutoMovieMotionMovement =
  | IAutoMovieMotionMovementClothFollow
  | IAutoMovieMotionMovementEntity
  | IAutoMovieMotionMovementFluid
  | IAutoMovieMotionMovementGroup
  | IAutoMovieMotionMovementLegged
  | IAutoMovieMotionMovementLeggedPose
  | IAutoMovieMotionMovementLine
  | IAutoMovieMotionMovementMate
  | IAutoMovieMotionMovementRigid
  | IAutoMovieMotionMovementSurface
  | IAutoMovieMotionMovementVehicle;
