import type { IAutoMovieMotionAckermannDrive } from "./IAutoMovieMotionAckermannDrive";
import type { IAutoMovieMotionAnimalDraftLaw } from "./IAutoMovieMotionAnimalDraftLaw";
import type { IAutoMovieMotionFlightContinuationLaw } from "./IAutoMovieMotionFlightContinuationLaw";
import type { IAutoMovieMotionFlightImpactLaw } from "./IAutoMovieMotionFlightImpactLaw";
import type { IAutoMovieMotionFlightLaunchLaw } from "./IAutoMovieMotionFlightLaunchLaw";
import type { IAutoMovieMotionLeggedFootfalls } from "./IAutoMovieMotionLeggedFootfalls";
import type { IAutoMovieMotionLeggedMove } from "./IAutoMovieMotionLeggedMove";
import type { IAutoMovieMotionLeggedTiming } from "./IAutoMovieMotionLeggedTiming";
import type { IAutoMovieMotionPickUpLaw } from "./IAutoMovieMotionPickUpLaw";
import type { IAutoMovieMotionPickUpLiftLaw } from "./IAutoMovieMotionPickUpLiftLaw";
import type { IAutoMovieMotionMovementLaw } from "./movement/IAutoMovieMotionMovementLaw";

/** Operations with explicit domain inputs and result kinds. */
export type IAutoMovieMotionLaw =
  | IAutoMovieMotionPickUpLiftLaw
  | IAutoMovieMotionPickUpLaw
  | IAutoMovieMotionAckermannDrive
  | IAutoMovieMotionAnimalDraftLaw
  | IAutoMovieMotionFlightContinuationLaw
  | IAutoMovieMotionFlightImpactLaw
  | IAutoMovieMotionFlightLaunchLaw
  | IAutoMovieMotionLeggedFootfalls
  | IAutoMovieMotionLeggedMove
  | IAutoMovieMotionLeggedTiming
  | IAutoMovieMotionMovementLaw;
