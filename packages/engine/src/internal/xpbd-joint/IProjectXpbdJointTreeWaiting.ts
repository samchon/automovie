import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";

/**
 * A node waiting in the walk, with the place of the joint into it.
 */
export interface IProjectXpbdJointTreeWaiting {
  node: AutoMovieEngineXpbdArticulation.INode;
  above: number;
}
