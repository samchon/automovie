import type {
  AutoMovieCoreMotionRotorcraft,
  IAutoMovieCoreKernelError,
} from "@automovie/core";

import type { IRotorBindingError } from "./IRotorBindingError";

/** Findings from the flight kernel or the displayed blade binding. */
export type IRotorcraftError =
  | IAutoMovieCoreKernelError<AutoMovieCoreMotionRotorcraft.RefusalKind>
  | IRotorBindingError;
