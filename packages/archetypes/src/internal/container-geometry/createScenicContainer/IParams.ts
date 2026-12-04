import type { Dimension } from "./Dimension";
import type { Kind } from "./Kind";

/**
 * A selected silhouette and optional fixed members of its dimension bands.
 */
export interface IParams extends Partial<Record<Dimension, number>> {
  /*
   * The selected silhouette.
   */
  kind: Kind;

  /*
   * The model id in the scene. Defaults to scenicContainer.
   */
  id?: string;
}
