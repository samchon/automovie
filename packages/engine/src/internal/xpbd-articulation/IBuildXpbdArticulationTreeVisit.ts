import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";

/**
 * A node waiting in the depth-first walk with its state's index.
 */
export interface IBuildXpbdArticulationTreeVisit {
  node: AutoMovieEngineXpbdArticulation.INode;
  state: number;
}
