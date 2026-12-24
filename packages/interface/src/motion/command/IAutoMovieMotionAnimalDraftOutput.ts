import type { IAutoMovieCompilerLocated } from "../../compiler/IAutoMovieCompilerLocated";
import type { IAutoMovieMotionError } from "../../errors/IAutoMovieMotionError";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { IAutoMovieMotionAnimalDraft } from "../entity/animal/IAutoMovieMotionAnimalDraft";
import type { IAutoMovieMotionVehicleDrive } from "../entity/vehicle/IAutoMovieMotionVehicleDrive";
import type { IAutoMovieMotionOccurrence } from "./IAutoMovieMotionOccurrence";

/**
 * The requested animalDraft result of one command.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
export interface IAutoMovieMotionAnimalDraftOutput {
  /** The result category. */
  readonly type: "animalDraft";

  /** Authored use that requested this result. */
  readonly occurrence: IAutoMovieMotionOccurrence;

  /** Result in the producing law’s original units and failure policy. */
  readonly value: IAutoMovieResult<
    IAutoMovieMotionAnimalDraft.IPlans<string, string, string, string>,
    IAutoMovieCompilerLocated<IAutoMovieMotionError | IAutoMovieMotionVehicleDrive.IError>,
    IAutoMovieMotionAnimalDraftOutput.IPartial | null
  >;
}

export namespace IAutoMovieMotionAnimalDraftOutput {
  /** The animal can still play when its cart cannot follow the hitch. */
  export interface IPartial extends Pick<
    IAutoMovieMotionAnimalDraft.IPlans<string, string, string, string>,
    "animal"
  > {
    readonly cart: null;
  }
}
