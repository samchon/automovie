import type { IAutoMovieMotionRigidShapeDisc } from "./IAutoMovieMotionRigidShapeDisc";
import type { IAutoMovieMotionRigidShapeEntity } from "./IAutoMovieMotionRigidShapeEntity";
import type { IAutoMovieMotionRigidShapePlate } from "./IAutoMovieMotionRigidShapePlate";
import type { IAutoMovieMotionRigidShapeProfile } from "./IAutoMovieMotionRigidShapeProfile";
import type { IAutoMovieMotionRigidShapeRound } from "./IAutoMovieMotionRigidShapeRound";
import type { IAutoMovieMotionRigidShapeShaft } from "./IAutoMovieMotionRigidShapeShaft";
import type { IAutoMovieMotionRigidShapeUpright } from "./IAutoMovieMotionRigidShapeUpright";

/** A loose body's contact shape and mass. */
export type IAutoMovieMotionRigidShape =
  | IAutoMovieMotionRigidShapeDisc
  | IAutoMovieMotionRigidShapeEntity
  | IAutoMovieMotionRigidShapePlate
  | IAutoMovieMotionRigidShapeProfile
  | IAutoMovieMotionRigidShapeRound
  | IAutoMovieMotionRigidShapeShaft
  | IAutoMovieMotionRigidShapeUpright;
