import type { IAutoMovieStagingStatement } from "@automovie/interface";

import { readSum } from "./readSum";

/**
 * Resolve a supplemental whole-turn goal. A half turn belongs to the short
 * arc. A short arc alone has no supplemental goal. An authored count of
 * zero, in contrast, tells the solver to keep that arc.
 */
export function readWinding(
  node: IAutoMovieStagingStatement,
): IAutoMovieStagingStatement | null {
  if (node.type !== "goal" || node.aim.type !== "frame") return node;
  const { turns } = node.aim;
  if (!turns || typeof turns.count === "number") return node;
  const { from, to } = turns.count;
  const degrees: number = readSum(to) - readSum(from);
  if (Math.abs(degrees) <= 180) return null;
  const count: number = Math.sign(degrees) *
    Math.ceil((Math.abs(degrees) - 180) / 360);
  return { ...node, aim: { ...node.aim, turns: { ...turns, count } } };
}
