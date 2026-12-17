import type {
  IAutoMovieMotionCall,
  IAutoMovieMotionParameter,
} from "@automovie/interface";

import type { IMotionResources } from "./resources/IMotionResources";

/** Direct inputs to one operation in a local declaration. */
export interface IMotionSignature {
  /** Nested invocations in source order, before selecting a runtime arm. */
  readonly children?: readonly IAutoMovieMotionCall[];
  /** Memoized on first resource proof or trace demand. */
  resources?: IMotionResources;
  readonly operands: readonly (readonly [slot: number, field: string])[];
  /** Fixed at binding, fixed for a segment, or observed at the point of use. */
  readonly inputs: readonly (readonly [
    name: string, kind: IAutoMovieMotionParameter["type"], field: string, stage: "prepare" | "segment" | "live",
  ])[];
  readonly effect: boolean;
  readonly result: "scalar" | "leggedTiming" | "leggedMove" | "ackermannDrive" | "clock" | "capture" | "flightLaunch" | "flightImpact" | "pickUpLift" | "output" | "invalid";
  /** The producing law returns a native success or refusal as data. */
  readonly outcome?: boolean;
  readonly operandKind?: "scalar" | "leggedTiming" | "leggedMove" | "flightLaunch" | "flightImpact" | "pickUpLift" | "outcome" | "movement" | "capture";
}
