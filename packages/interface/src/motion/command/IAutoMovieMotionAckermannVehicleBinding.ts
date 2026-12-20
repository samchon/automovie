import type { IAutoMovieCompilerReference } from "../../compiler";

/** One vehicle rig and its Ackermann steering geometry. */
export interface IAutoMovieMotionAckermannVehicleBinding {
  /** The input category. */
  readonly type: "ackermannVehicle";

  /** Name in the binding environment. */
  readonly name: string;

  /** Resolve both the rig and the steering geometry from one model. */
  readonly model: IAutoMovieCompilerReference<"model" | "supplied-model">;
}
