import type { IAutoMovieSoftBodyDomain } from "../../soft/IAutoMovieSoftBodyDomain";

/**
 * One cloth panel drawn from a soft-body domain.
 *
 * @todo Waits for the engine's new formations, garments and effects. Then a
 *   list of drawables with their owner and cost replaces the kinds here.
 */
export interface IAutoMovieRenderSoftPanel {
  /** The domain whose lattice is drawn as one panel. */
  domain: IAutoMovieSoftBodyDomain;

  /** Semantic id of the owning building space, or `null` when unowned. */
  owner: string | null;

  /** Material id the panel is drawn with, or `null` for the default. */
  material: string | null;
}
