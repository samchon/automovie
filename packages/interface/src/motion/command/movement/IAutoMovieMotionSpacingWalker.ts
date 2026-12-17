import type { IAutoMovieMotionHumanAttribute } from "../../human/law/IAutoMovieMotionHumanAttribute";
import type { IAutoMovieProficiency } from "../../profile/IAutoMovieProficiency";

/**
 * One performer of a group that travels on foot.
 *
 * The compiler takes the performer's leg length and shoulder breadth from their
 * own body. Every draw is keyed by the subject, so another member changes none
 * of this one's.
 */
export interface IAutoMovieMotionSpacingWalker {
  /** The performer's subject id. They set out from their starting place. */
  readonly subject: string;

  /** The performer's skill. */
  readonly proficiency: IAutoMovieProficiency;

  /** The performer's attributes; an attribute not stated has no effect. */
  readonly attributes: Readonly<
    Partial<Record<IAutoMovieMotionHumanAttribute.Name, number>>
  >;
}
