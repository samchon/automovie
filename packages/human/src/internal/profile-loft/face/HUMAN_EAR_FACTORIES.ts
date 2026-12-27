import type { IAutoMovieHumanParts } from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../../model";

/**
 * Each implementation owns its revision. Both processes construct the
 * profile locally from the same immutable selection.
 */
export const HUMAN_EAR_FACTORIES: Readonly<Record<string, IAutoMovieHumanPartFactories.IEar>> = Object.freeze(
  {
    anatomical: Object.freeze({
      revision: "1",
      outline: false,
      prepare: ({ anatomical }: IAutoMovieHumanPartFactories.IEarInput) =>
        anatomical(),
    }),
    outline: Object.freeze({
      revision: "1",
      outline: true,
      prepare: (
        { anatomical, selection }: IAutoMovieHumanPartFactories.IEarInput,
      ) =>
        anatomical(outline(selection)),
    }),
  },
);

/** Join consecutive radii linearly, including the last to the first, without overshoot. */
function outline(
  { reach }: IAutoMovieHumanParts.IEar,
): (turn: number) => number {
  const widest: number = reach!.reduce((high, r) => Math.max(high, r), 0);
  const radii: readonly number[] = reach!.map((radius) => radius / widest);
  return (turn: number): number => {
    const fraction: number = turn - Math.floor(turn);
    const at: number = fraction * radii.length;
    const knot: number = Math.round(at);
    if (fraction === knot / radii.length) return radii[knot]!;
    const index: number = Math.floor(at);
    const share: number = at - index;
    const from: number = radii[index % radii.length]!;
    const to: number = radii[(index + 1) % radii.length]!;
    return (1 - share) * from + share * to;
  };
}
