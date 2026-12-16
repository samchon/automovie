import type { IAutoMovieMotionOccurrence } from "./IAutoMovieMotionOccurrence";
import type { IAutoMovieMotionAnimalDraft } from "../entity/animal/IAutoMovieMotionAnimalDraft";

/** The requested animalDraft result of one command. */
export interface IAutoMovieMotionAnimalDraftOutput {
  /** The result category. */
  readonly type: "animalDraft";

  /** Authored use that requested this result. */
  readonly occurrence: IAutoMovieMotionOccurrence;

  /** Result in the producing law’s original units and failure policy. */
  readonly value: IAutoMovieMotionAnimalDraft.IResult<string, string, string, string>;
}
