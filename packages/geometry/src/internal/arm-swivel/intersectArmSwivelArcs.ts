import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import { shortestDegrees } from "../scalar-arithmetic/scalarArithmetic/shortestDegrees";
import { complementArcs } from "../swivel-arcs/complementArcs";
import { unionArcs } from "../swivel-arcs/unionArcs";
import type { ArmSwivelArcs } from "./ArmSwivelArcs";
import type { CommonArmSwivels } from "./CommonArmSwivels";

/**
 * Intersect the admitted swivels of several keys of one arm.
 *
 * Every key must measure its swivel from the same place, as `IArmSwivelKey`
 * states. A swivel is common when no key refuses it or leaves it undecided, so
 * the intersection is the complement of one union.
 */
export function intersectArmSwivelArcs(
  keys: readonly ArmSwivelArcs[],
): CommonArmSwivels {
  const refused: CommonArmSwivels.IConflict[] = [];
  const undecided: ArmSwivelArcs.ISwept["undecided"][number][] = [];
  for (const [key, arcs] of keys.entries()) {
    if (arcs.type === "fixed")
      return { type: "fixed", key, limits: arcs.limits };
    for (const refusal of arcs.refused) refused.push({ key, refusal });
    undecided.push(...arcs.undecided);
  }
  const refusals = refused.map(({ refusal }) => refusal);
  const arcs = complementArcs(unionArcs([...refusals, ...undecided]));
  if (arcs.length !== 0) return { type: "feasible", arcs: arcs.map(measured) };
  const open = complementArcs(unionArcs(refusals));
  return open.length === 0
    ? { type: "empty", conflict: cover(refused) }
    : { type: "undecided", arcs: open.map(measured) };
}

function measured(
  { from, to }: IAutoMovieSwivelArcs.IArc,
): CommonArmSwivels.IArc {
  return {
    from,
    to,
    middle: (from + to) / 2,
    nearest: nearestToZero(from, to),
  };
}

/** The swivel of an arc nearest 0. */
function nearestToZero(from: number, to: number): number {
  if (from === 0 || to >= 360) return 0;
  const [low, high] = [shortestDegrees(from), shortestDegrees(to)];
  return Math.abs(low) <= Math.abs(high) ? low : high;
}

/**
 * Cover the turn from 0 to 360 with as few of the refusals as possible, by
 * taking at each uncovered swivel the refusal that reaches farthest.
 */
function cover(
  refused: readonly CommonArmSwivels.IConflict[],
): CommonArmSwivels.IConflict[] {
  const chosen: CommonArmSwivels.IConflict[] = [];
  let reached: number = 0;
  while (reached < 360) {
    const from: number = reached;
    const next = refused
      .filter(({ refusal }) => refusal.from <= from)
      .reduce((a, b) => (b.refusal.to > a.refusal.to ? b : a));
    chosen.push(next);
    reached = next.refusal.to;
  }
  return chosen;
}
