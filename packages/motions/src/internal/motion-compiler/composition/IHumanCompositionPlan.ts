import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
} from "@automovie/interface";

import type { prepareHumanAuthoringResult } from "../../part-composition/prepareHumanAuthoringResult";
import type { IHumanCompositionSignature } from "./IHumanCompositionSignature";

/** Local operation dependencies and the reader for one admitted declaration. */
export interface IHumanCompositionPlan<
  Phase extends string,
  Alias extends string,
> {
  /** Local value and effect dependencies, indexed on the first inspection. */
  readonly signatures: readonly IHumanCompositionSignature[];

  /** Run one occurrence with live handles and a fresh set of part outcomes. */
  prepare(
    context: IAutoMovieMotionHumanActionContext,
    binding?: IAutoMovieMotionHumanBinding<Phase, Alias>,
  ): ReturnType<typeof prepareHumanAuthoringResult>;
}
