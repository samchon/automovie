import type { IAutoMovieMotionParameter, IAutoMovieMotionCall } from "@automovie/interface";

import type { IMotionResources } from "./resources/IMotionResources";

/** Direct inputs to one operation in a local declaration. */
export interface IMotionSignature {
  /** Nested invocations in source order, before selecting a runtime arm. */
  readonly children?: readonly IAutoMovieMotionCall[];
  /** Memoized on first resource proof or trace demand. */
  resources?: IMotionResources;
  readonly operands: readonly (readonly [slot: number, field: string])[];
  readonly inputs: readonly (readonly [name: string, kind: IAutoMovieMotionParameter["type"], field: string])[];
  readonly effect: boolean;
  readonly result: "scalar" | "leggedTiming" | "leggedMove" | "ackermannDrive" | "clock" | "capture" | "flightLaunch" | "flightImpact" | "output" | "invalid";
  /** The producing law returns a native success or refusal as data. */
  readonly outcome?: boolean;
  readonly operandKind?: "scalar" | "leggedTiming" | "leggedMove" | "flightLaunch" | "flightImpact" | "outcome" | "movement" | "capture";
}
