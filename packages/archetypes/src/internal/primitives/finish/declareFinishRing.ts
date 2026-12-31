import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";

/** A ring open round local Y from the closed section of its wall. */
export function declareFinishRing(input: AutoMovieArchetypeFinish.IRing): AutoMovieArchetypeFinish.Drawing {
  const { section, bore } = input;
  const wall = bore === undefined || bore === "square"
    ? 2
    : AutoMovieArchetypeMeasure.difference(1, bore);
  const points = section.map(([share, height, rise]) => [
    bore === undefined
      ? share
      : bore === "square"
        ? [1, AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([2, share] as const), 2)] as const
        : AutoMovieArchetypeMeasure.sum([bore, AutoMovieArchetypeMeasure.product([share, wall] as const)] as const),
    rise === undefined || rise === 0
      ? height
      : [height, AutoMovieArchetypeMeasure.product([rise, wall] as const)] as const,
  ] as const);
  return {
    type: "finish",
    unit: bore === undefined ? "wall" : bore === "square" ? "y" : "x",
    bodies: [{
      form: {
        type: "turned",
        ...(bore === undefined && { wall: true as const }),
        meridian: [...points, points[0]!],
      },
    }],
  };
}
