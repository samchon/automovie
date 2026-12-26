import type { IAutoMovieHumanParts } from "@automovie/interface";

/** Produce the outer contour in the plate frame. The auricle and hollow share it. */
interface IFactory {
  readonly revision: string;
  readonly outline: boolean;
  prepare(selection: IAutoMovieHumanParts.IEar): ((turn: number) => number) | undefined;
}

/**
 * Each implementation owns its revision. Both processes construct the
 * profile locally from the same immutable selection.
 */
export const HUMAN_EAR_FACTORIES: Readonly<Record<string, IFactory>> = Object.freeze({
  anatomical: Object.freeze({ revision: "1", outline: false, prepare: (): undefined => undefined }),
  outline: Object.freeze({ revision: "1", outline: true, prepare: outline }),
});

/** Join consecutive radii linearly, including the last to the first, without overshoot. */
function outline({ reach }: IAutoMovieHumanParts.IEar): (turn: number) => number {
  const widest: number = reach!.reduce((high, r) => Math.max(high, r), 0);
  const radii: readonly number[] = reach!.map((radius) => radius / widest);
  return (turn: number): number => {
    const at: number = (turn - Math.floor(turn)) * radii.length;
    const index: number = Math.floor(at);
    const share: number = at - index;
    const from: number = radii[index % radii.length]!;
    const to: number = radii[(index + 1) % radii.length]!;
    return (1 - share) * from + share * to;
  };
}
