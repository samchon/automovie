import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { IEquineScramblePath } from "./IEquineScramblePath";

/**
 * One bound of a scramble window: its seconds and the hoof's paths through it.
 */
export interface IEquineScrambleBound {
  /**
   * Film second the bound starts.
   */
  start: number;
  /**
   * Film second it ends.
   */
  end: number;
  /**
   * Its middle second, where a fore lands and a hind lifts.
   */
  middle: number;
  /**
   * The path the hoof swings along.
   */
  swing: () => AutoMovieArchetype.IAdmission<IEquineScramblePath>;
  /**
   * The foothold the hoof stands on.
   */
  standing: () => AutoMovieArchetype.IAdmission<IEquineScramblePath>;
}
