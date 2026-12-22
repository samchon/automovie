import {
  AutoMovieGeometryChainFitOperations as Fit,
  AutoMovieGeometryMath as MathOps,
} from "@automovie/geometry";

import { insetRange } from "./insetRange";

type Props = Parameters<typeof Fit.prepareArmSwivelArcs>[0];
type Joint = Props["upper"];

/**
 * Prepare the least turn of an elbow about the line from shoulder to wrist that
 * brings an arm within its ranges.
 *
 * An authored bend says where the elbow should point. Where the arm cannot bend
 * that way, the nearest bend that it has is meant. Where it has none, the one
 * nearest its ranges is, from which the rest of the body can make up for less.
 */
export function prepareNearestSwivel({ upper, lower, hand, carry }: Props): (key: Parameters<ReturnType<typeof Fit.prepareArmSwivelArcs>>[0]) => number {
  const inset = (joint: Joint): Joint => ({ ...joint, constraint: joint.constraint && insetRange(joint.constraint) });
  const forearm: Joint = inset(lower);
  const read = Fit.prepareArmSwivelArcs({ upper: inset(upper), hand: inset(hand), carry,
    // How far the elbow bends follows from the wrist's place at every turn.
    lower: { ...forearm, constraint: forearm.constraint && { ...forearm.constraint, flexion: { min: -180, max: 180 } } } });
  return (key) => {
    const found = read(key);
    if (found.type === "empty") return MathOps.shortestDegrees(found.witness.swivel);
    if (found.type !== "feasible" || found.arcs === "all") return 0;
    let nearest: number = Infinity;
    for (const { from, to } of found.arcs) {
      if (from <= 0 || to >= 360) return 0;
      for (const end of [from, to].map((angle) => MathOps.shortestDegrees(angle)))
        if (Math.abs(end) < Math.abs(nearest)) nearest = end;
    }
    return nearest;
  };
}
