import type { AutoMovieCoreXpbdArticulation } from "../../physics/solver/AutoMovieCoreXpbdArticulation";

/**
 * A node waiting in the walk, with the place of the joint into it.
 */
export interface IProjectXpbdJointTreeWaiting {
  node: AutoMovieCoreXpbdArticulation.INode;
  above: number;
}
