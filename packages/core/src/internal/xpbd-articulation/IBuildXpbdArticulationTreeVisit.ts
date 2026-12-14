import type { AutoMovieCoreXpbdArticulation } from "../../physics/AutoMovieCoreXpbdArticulation";

/**
 * A node waiting in the depth-first walk with its state's index.
 */
export interface IBuildXpbdArticulationTreeVisit {
  node: AutoMovieCoreXpbdArticulation.INode;
  state: number;
}
