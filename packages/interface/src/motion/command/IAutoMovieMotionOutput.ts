import type { IAutoMovieMotionAckermannDriveOutput } from "./IAutoMovieMotionAckermannDriveOutput";
import type { IAutoMovieMotionAnimalDraftOutput } from "./IAutoMovieMotionAnimalDraftOutput";
import type { IAutoMovieMotionClockOutput } from "./IAutoMovieMotionClockOutput";
import type { IAutoMovieMotionEmitOutput } from "./IAutoMovieMotionEmitOutput";
import type { IAutoMovieMotionFlightContinuationOutput } from "./IAutoMovieMotionFlightContinuationOutput";
import type { IAutoMovieMotionFlightImpactOutput } from "./IAutoMovieMotionFlightImpactOutput";
import type { IAutoMovieMotionFlightLaunchOutput } from "./IAutoMovieMotionFlightLaunchOutput";
import type { IAutoMovieMotionFrameOutput } from "./IAutoMovieMotionFrameOutput";
import type { IAutoMovieMotionHumanOutput } from "./IAutoMovieMotionHumanOutput";
import type { IAutoMovieMotionLeggedFootfallsOutput } from "./IAutoMovieMotionLeggedFootfallsOutput";
import type { IAutoMovieMotionLeggedMoveOutput } from "./IAutoMovieMotionLeggedMoveOutput";
import type { IAutoMovieMotionPickUpLiftOutput } from "./IAutoMovieMotionPickUpLiftOutput";
import type { IAutoMovieMotionScalarOutput } from "./IAutoMovieMotionScalarOutput";
import type { IAutoMovieMotionTrackOutput } from "./IAutoMovieMotionTrackOutput";
import type { IAutoMovieMotionMovementOutput } from "./movement/IAutoMovieMotionMovementOutput";

/** A prepared result in the requested publication order. */
export type IAutoMovieMotionOutput =
  | IAutoMovieMotionClockOutput
  | IAutoMovieMotionAckermannDriveOutput
  | IAutoMovieMotionAnimalDraftOutput
  | IAutoMovieMotionEmitOutput
  | IAutoMovieMotionFlightContinuationOutput
  | IAutoMovieMotionFlightImpactOutput
  | IAutoMovieMotionFlightLaunchOutput
  | IAutoMovieMotionHumanOutput
  | IAutoMovieMotionFrameOutput
  | IAutoMovieMotionLeggedFootfallsOutput
  | IAutoMovieMotionLeggedMoveOutput
  | IAutoMovieMotionMovementOutput
  | IAutoMovieMotionScalarOutput
  | IAutoMovieMotionPickUpLiftOutput
  | IAutoMovieMotionTrackOutput;
