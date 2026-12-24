import type { IAutoMovieCompilerLocation } from "../../compiler/IAutoMovieCompilerLocation";
import type { IAutoMovieMotionAckermannVehicleBinding } from "./IAutoMovieMotionAckermannVehicleBinding";
import type { IAutoMovieMotionAgendaRoutesBinding } from "./IAutoMovieMotionAgendaRoutesBinding";
import type { IAutoMovieMotionDraftCartBinding } from "./IAutoMovieMotionDraftCartBinding";
import type { IAutoMovieMotionFlightBounceBinding } from "./IAutoMovieMotionFlightBounceBinding";
import type { IAutoMovieMotionFlightLaunchBinding } from "./IAutoMovieMotionFlightLaunchBinding";
import type { IAutoMovieMotionFlightPlaneBinding } from "./IAutoMovieMotionFlightPlaneBinding";
import type { IAutoMovieMotionHumanInput } from "./IAutoMovieMotionHumanInput";
import type { IAutoMovieMotionLeggedSupportBinding } from "./IAutoMovieMotionLeggedSupportBinding";
import type { IAutoMovieMotionLeggedTimingBinding } from "./IAutoMovieMotionLeggedTimingBinding";
import type { IAutoMovieMotionPlacementInput } from "./IAutoMovieMotionPlacementInput";
import type { IAutoMovieMotionScalarInput } from "./IAutoMovieMotionScalarInput";
import type { IAutoMovieMotionSecondsInput } from "./IAutoMovieMotionSecondsInput";
import type { IAutoMovieMotionSelectorInput } from "./IAutoMovieMotionSelectorInput";
import type { IAutoMovieMotionVehicleCourseBinding } from "./IAutoMovieMotionVehicleCourseBinding";
import type { IAutoMovieMotionMovementBinding } from "./movement/IAutoMovieMotionMovementBinding";

/**
 * One named value or declaration reference for a program occurrence.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
export type IAutoMovieMotionBinding = IAutoMovieMotionBinding.ISource & (
  | IAutoMovieMotionPlacementInput
  | IAutoMovieMotionAckermannVehicleBinding
  | IAutoMovieMotionAgendaRoutesBinding
  | IAutoMovieMotionVehicleCourseBinding
  | IAutoMovieMotionDraftCartBinding
  | IAutoMovieMotionFlightBounceBinding
  | IAutoMovieMotionFlightLaunchBinding
  | IAutoMovieMotionFlightPlaneBinding
  | IAutoMovieMotionHumanInput
  | IAutoMovieMotionLeggedSupportBinding
  | IAutoMovieMotionLeggedTimingBinding
  | IAutoMovieMotionMovementBinding
  | IAutoMovieMotionScalarInput
  | IAutoMovieMotionSecondsInput
  | IAutoMovieMotionSelectorInput
);

export namespace IAutoMovieMotionBinding {
  export interface ISource {
    /** Override the enclosing action site. Omit for an unlocated host value. */
    readonly location?: IAutoMovieCompilerLocation;
  }
}
