import type { IAutoMovieMotionAckermannVehicleBinding } from "./IAutoMovieMotionAckermannVehicleBinding";
import type { IAutoMovieMotionAgendaRoutesBinding } from "./IAutoMovieMotionAgendaRoutesBinding";
import type { IAutoMovieMotionDraftCartBinding } from "./IAutoMovieMotionDraftCartBinding";
import type { IAutoMovieMotionFlightBounceBinding } from "./IAutoMovieMotionFlightBounceBinding";
import type { IAutoMovieMotionFlightLaunchBinding } from "./IAutoMovieMotionFlightLaunchBinding";
import type { IAutoMovieMotionFlightPlaneBinding } from "./IAutoMovieMotionFlightPlaneBinding";
import type { IAutoMovieMotionHumanInput } from "./IAutoMovieMotionHumanInput";
import type { IAutoMovieMotionLeggedSupportBinding } from "./IAutoMovieMotionLeggedSupportBinding";
import type { IAutoMovieMotionLeggedTimingBinding } from "./IAutoMovieMotionLeggedTimingBinding";
import type { IAutoMovieMotionOpaqueInput } from "./IAutoMovieMotionOpaqueInput";
import type { IAutoMovieMotionPlacementInput } from "./IAutoMovieMotionPlacementInput";
import type { IAutoMovieMotionScalarInput } from "./IAutoMovieMotionScalarInput";
import type { IAutoMovieMotionSecondsInput } from "./IAutoMovieMotionSecondsInput";
import type { IAutoMovieMotionSelectorInput } from "./IAutoMovieMotionSelectorInput";
import type { IAutoMovieMotionVehicleCourseBinding } from "./IAutoMovieMotionVehicleCourseBinding";
import type { IAutoMovieMotionMovementBinding } from "./movement/IAutoMovieMotionMovementBinding";

/** One value or live handle in a prepared program environment. */
export type IAutoMovieMotionBinding =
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
  | IAutoMovieMotionOpaqueInput
  | IAutoMovieMotionScalarInput
  | IAutoMovieMotionSecondsInput
  | IAutoMovieMotionSelectorInput;
