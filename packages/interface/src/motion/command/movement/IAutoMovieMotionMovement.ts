import type { IAutoMovieMotionMovementClothClosure } from "./IAutoMovieMotionMovementClothClosure";
import type { IAutoMovieMotionMovementClothDressing } from "./IAutoMovieMotionMovementClothDressing";
import type { IAutoMovieMotionMovementClothFollow } from "./IAutoMovieMotionMovementClothFollow";
import type { IAutoMovieMotionMovementDrawn } from "./IAutoMovieMotionMovementDrawn";
import type { IAutoMovieMotionMovementEntity } from "./IAutoMovieMotionMovementEntity";
import type { IAutoMovieMotionMovementFluid } from "./IAutoMovieMotionMovementFluid";
import type { IAutoMovieMotionMovementGroup } from "./IAutoMovieMotionMovementGroup";
import type { IAutoMovieMotionMovementHitch } from "./IAutoMovieMotionMovementHitch";
import type { IAutoMovieMotionMovementLegged } from "./IAutoMovieMotionMovementLegged";
import type { IAutoMovieMotionMovementLeggedAct } from "./IAutoMovieMotionMovementLeggedAct";
import type { IAutoMovieMotionMovementLeggedPose } from "./IAutoMovieMotionMovementLeggedPose";
import type { IAutoMovieMotionMovementLeggedSpans } from "./IAutoMovieMotionMovementLeggedSpans";
import type { IAutoMovieMotionMovementLine } from "./IAutoMovieMotionMovementLine";
import type { IAutoMovieMotionMovementMate } from "./IAutoMovieMotionMovementMate";
import type { IAutoMovieMotionMovementOccurrence } from "./IAutoMovieMotionMovementOccurrence";
import type { IAutoMovieMotionMovementRecurring } from "./IAutoMovieMotionMovementRecurring";
import type { IAutoMovieMotionMovementRigid } from "./IAutoMovieMotionMovementRigid";
import type { IAutoMovieMotionMovementSurface } from "./IAutoMovieMotionMovementSurface";
import type { IAutoMovieMotionMovementVehicle } from "./IAutoMovieMotionMovementVehicle";

/**
 * Inline movements have independent occurrences.
 *
 * Reusing one object still places it twice. Address a placed result by
 * performer and action to reuse it.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export type IAutoMovieMotionMovement =
  | IAutoMovieMotionMovementOccurrence
  | IAutoMovieMotionMovementClothClosure
  | IAutoMovieMotionMovementClothDressing
  | IAutoMovieMotionMovementClothFollow
  | IAutoMovieMotionMovementDrawn
  | IAutoMovieMotionMovementEntity
  | IAutoMovieMotionMovementFluid
  | IAutoMovieMotionMovementGroup
  | IAutoMovieMotionMovementHitch
  | IAutoMovieMotionMovementLegged
  | IAutoMovieMotionMovementLeggedAct
  | IAutoMovieMotionMovementLeggedPose
  | IAutoMovieMotionMovementLeggedSpans
  | IAutoMovieMotionMovementLine
  | IAutoMovieMotionMovementMate
  | IAutoMovieMotionMovementRecurring
  | IAutoMovieMotionMovementRigid
  | IAutoMovieMotionMovementSurface
  | IAutoMovieMotionMovementVehicle;
