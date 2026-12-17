import type { AutoMovieModelUnit } from "./AutoMovieModelUnit";

/**
 * A dimension the variant has and no source gives: a pony's thigh bone.
 *
 * It has no range and no default, because either would state a size nobody
 * measured. Only the author can decide it, and a draw that needs it refuses to
 * guess.
 */
export interface IAutoMovieModelUnmeasured {
  /** Unit the author states it in. */
  unit: AutoMovieModelUnit;

  /** What was searched for it without success; the refusal carries it. */
  searched: string;
}
