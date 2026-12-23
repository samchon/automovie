import type { IAutoMovieMotionAckermannDriveOutput } from "./IAutoMovieMotionAckermannDriveOutput";
import type { IAutoMovieMotionAgendaOutput } from "./IAutoMovieMotionAgendaOutput";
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
import type { IAutoMovieMotionScalarOutput } from "./IAutoMovieMotionScalarOutput";
import type { IAutoMovieMotionTrackOutput } from "./IAutoMovieMotionTrackOutput";
import type { IAutoMovieMotionMovementOutput } from "./movement/IAutoMovieMotionMovementOutput";

/**
 * A prepared result in the requested publication order.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
export type IAutoMovieMotionOutput =
  | IAutoMovieMotionClockOutput
  | IAutoMovieMotionAckermannDriveOutput
  | IAutoMovieMotionAgendaOutput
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
  | IAutoMovieMotionTrackOutput;
