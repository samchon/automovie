import type { IAutoMovieArchetypeError } from "../errors/IAutoMovieArchetypeError";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieAffordance } from "./IAutoMovieAffordance";

/**
 * A model's optional shortcut for one articulated contact in local metres.
 *
 * Bind this reader to the same model generation as the complete articulation.
 * Every call observes absolute travels. The caller supplies world placement.
 */
export interface IAutoMovieArticulationSite<
  State = Readonly<Record<string, number>>,
> {
  /** A projected contact, or undefined to request complete articulation. */
  (id: string, state: State): IAutoMovieAffordance | undefined;

  /**
   * Bind a stable contact name once for a model with fixed site membership.
   *
   * The returned reader supersedes the shortcut above. Undefined requires
   * complete articulation. A result with null value proves the site absent
   * in this model. A failed result retains the same contact and ordered
   * model findings as full articulation, common to all sites at these travels.
   */
  readonly select?: (id: string) => (state: State) =>
    IAutoMovieResult<IAutoMovieAffordance | null, IAutoMovieArchetypeError> | undefined;
}
