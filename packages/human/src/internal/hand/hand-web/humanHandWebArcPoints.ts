import type {
  IAutoMovieHumanHandClear,
  IAutoMovieHumanHandWeb,
} from "@automovie/interface";

import { HUMAN_HAND_VECTOR_TWO_PI } from "../hand-vector/HUMAN_HAND_VECTOR_TWO_PI";

/** A child's arcs of its parent's ring, sampled, each to stand behind its first section. */
export function humanHandWebArcPoints(
  ring: IAutoMovieHumanHandWeb.ArcPointsRing,
  arcs: IAutoMovieHumanHandWeb.ArcPointsArcs,
): IAutoMovieHumanHandClear[] {
  return arcs.flatMap(
    ([from, to]: [number, number]): IAutoMovieHumanHandClear[] => {
      const span: number =
        to >= from ? to - from : to + HUMAN_HAND_VECTOR_TWO_PI - from;
      return Array.from(
        { length: ARC_SAMPLES + 1 },
        (_: unknown, i: number): IAutoMovieHumanHandClear => ({
          point: ring(from + (span * i) / ARC_SAMPLES),
          margin: ARC_CLEARANCE,
        }),
      );
    },
  );
}

/**
 * How far it stands past every point of its arcs, mm of the form.
 */
const ARC_CLEARANCE: number = 2;

/**
 * Samples of each arc read for that clearance.
 */
const ARC_SAMPLES: number = 32;
