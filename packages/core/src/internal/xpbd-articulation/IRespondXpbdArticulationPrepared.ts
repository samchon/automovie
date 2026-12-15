import type { AutoMovieCoreXpbdArticulation } from "../../physics/solver/AutoMovieCoreXpbdArticulation";
import type { prepareXpbdArticulationPropagation } from "./prepareXpbdArticulationPropagation";

/**
 * A tree built and factored for one position pass.
 */
export interface IRespondXpbdArticulationPrepared {
  /**
   * The tree.
   */
  tree: AutoMovieCoreXpbdArticulation.ITree;

  /**
   * Propagation at `h = 0`, with the axes held so far.
   */
  propagate: ReturnType<typeof prepareXpbdArticulationPropagation>;

  /**
   * Each edge's free coordinates as the pass has moved them
   * (`readXpbdJointCoordinate`); none for an axis with no coordinate of its
   * own.
   */
  coordinates: (number | null)[][];
}
