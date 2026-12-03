import type { IAutoMovieCutFailure } from "./IAutoMovieCutFailure";
import type { IAutoMovieCutSuccess } from "./IAutoMovieCutSuccess";

/**
 * What `cutSequence` returns for one edit plan: the {@link IAutoMovieSequence}
 * the ASSEMBLE stage edited, or every contradiction that stopped it.
 */
export type IAutoMovieCut = IAutoMovieCutSuccess | IAutoMovieCutFailure;
