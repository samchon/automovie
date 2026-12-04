import type { IAutoMovieHumanHandClear, IAutoMovieHumanHandWeb } from "@automovie/interface";
import { AutoMovieHumanHandVector } from "../../../generation/AutoMovieHumanHandVector";

export function arcPoints(
  ring: IAutoMovieHumanHandWeb.ArcPointsRing,
  arcs: IAutoMovieHumanHandWeb.ArcPointsArcs,
): IAutoMovieHumanHandClear[] {
  return arcs.flatMap(
    ([from, to]: [number, number]): IAutoMovieHumanHandClear[] => {
      const span: number =
        to >= from ? to - from : to + AutoMovieHumanHandVector.TWO_PI - from;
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

/*
 * How far it stands past every point of its arcs, mm of the form.
 */
const ARC_CLEARANCE: number = 2;

/*
 * Samples of each arc read for that clearance.
 */
const ARC_SAMPLES: number = 32;
