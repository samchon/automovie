import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import type { IProjectXpbdJointTreeNode } from "./IProjectXpbdJointTreeNode";

/**
 * A body's node before the elimination.
 */
export function bodyProjectXpbdJointTreeNode(
  body: AutoMovieCoreXpbdBody,
  block: number[][],
  parent: number,
  coupling: number[][],
): IProjectXpbdJointTreeNode {
  return {
    matrix: block.map((row: number[]): number[] => [...row]),
    right: [0, 0, 0, 0, 0, 0],
    parent,
    coupling,
    body,
    mass: block,
  };
}
