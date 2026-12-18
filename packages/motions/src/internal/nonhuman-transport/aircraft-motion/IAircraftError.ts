import type {
  AutoMovieCoreMotionFlight,
  IAutoMovieCoreKernelError,
} from "@automovie/core";

import type { IPropellerError } from "./IPropellerError";

/** A finding about the authored course or a named propeller. */
export type IAircraftError =
  | IAutoMovieCoreKernelError<AutoMovieCoreMotionFlight.RefusalKind>
  | IPropellerError;
