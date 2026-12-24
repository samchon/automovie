import type { AutoMovieKinematicsPoseJoining } from "../../services/AutoMovieKinematicsPoseJoining";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { tellJoin } from "./tellJoin";

/** Bring solved poses into the order of time, with the later one of two that are at one second. */
export function orderKnots(
  knots: readonly AutoMovieKinematicsPoseJoining.IKnot[],
  told: StagedFinding[],
): readonly AutoMovieKinematicsPoseJoining.IKnot[] {
  const known: Map<number, AutoMovieKinematicsPoseJoining.IKnot> = new Map();
  for (const knot of knots) {
    if (known.has(knot.second))
      told.push(tellJoin({
        kind: "conflict",
        value: knot.second,
        expected: "One solved pose at each second",
        reason: `Two poses are solved for ${knot.second} s, and nothing lies between them. The later one is taken.`,
        fix: "Make one moment of both, with what is asked before it and after it.",
      }, null));
    known.set(knot.second, knot);
  }
  return [...known.values()].sort((a, b) => a.second - b.second);
}
