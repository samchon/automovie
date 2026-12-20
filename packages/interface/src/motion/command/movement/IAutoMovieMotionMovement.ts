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
 * Inline movements have independent occurrences.
 *
 * Reusing one object still places it twice. Address a placed result by
 * performer and action to reuse it.
 */
export type IAutoMovieMotionMovement =
  | IAutoMovieMotionMovement.IOccurrence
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

export namespace IAutoMovieMotionMovement {
  /** The placed track or a named action on it. Cycles and ambiguity refuse. */
  export interface IOccurrence {
    readonly type: "occurrence";
    readonly performer: string;
    readonly action?: string;
    /** Require a specific output when an action publishes multiple movements. */
    readonly output?: string;
  }
}
