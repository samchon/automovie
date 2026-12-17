import type { IAutoMovieMotionMovementClothClosure } from "./IAutoMovieMotionMovementClothClosure";
import type { IAutoMovieMotionMovementClothDressing } from "./IAutoMovieMotionMovementClothDressing";
import type { IAutoMovieMotionMovementClothFollow } from "./IAutoMovieMotionMovementClothFollow";
import type { IAutoMovieMotionMovementDrawn } from "./IAutoMovieMotionMovementDrawn";
import type { IAutoMovieMotionMovementEntity } from "./IAutoMovieMotionMovementEntity";
import type { IAutoMovieMotionMovementFluid } from "./IAutoMovieMotionMovementFluid";
import type { IAutoMovieMotionMovementGroup } from "./IAutoMovieMotionMovementGroup";
import type { IAutoMovieMotionMovementHitch } from "./IAutoMovieMotionMovementHitch";
import type { IAutoMovieMotionMovementLegged } from "./IAutoMovieMotionMovementLegged";
import type { IAutoMovieMotionMovementLeggedPose } from "./IAutoMovieMotionMovementLeggedPose";
import type { IAutoMovieMotionMovementLine } from "./IAutoMovieMotionMovementLine";
import type { IAutoMovieMotionMovementMate } from "./IAutoMovieMotionMovementMate";
import type { IAutoMovieMotionMovementRecurring } from "./IAutoMovieMotionMovementRecurring";
import type { IAutoMovieMotionMovementRigid } from "./IAutoMovieMotionMovementRigid";
import type { IAutoMovieMotionMovementSurface } from "./IAutoMovieMotionMovementSurface";
import type { IAutoMovieMotionMovementVehicle } from "./IAutoMovieMotionMovementVehicle";

/**
 * The movement of something other than a person, as plain data. A movement
 * that starts from another names it, and one object named twice is one movement.
 */
export type IAutoMovieMotionMovement =
  | IAutoMovieMotionMovementClothClosure
  | IAutoMovieMotionMovementClothDressing
  | IAutoMovieMotionMovementClothFollow
  | IAutoMovieMotionMovementDrawn
  | IAutoMovieMotionMovementEntity
  | IAutoMovieMotionMovementFluid
  | IAutoMovieMotionMovementGroup
  | IAutoMovieMotionMovementHitch
  | IAutoMovieMotionMovementLegged
  | IAutoMovieMotionMovementLeggedPose
  | IAutoMovieMotionMovementLine
  | IAutoMovieMotionMovementMate
  | IAutoMovieMotionMovementRecurring
  | IAutoMovieMotionMovementRigid
  | IAutoMovieMotionMovementSurface
  | IAutoMovieMotionMovementVehicle;
