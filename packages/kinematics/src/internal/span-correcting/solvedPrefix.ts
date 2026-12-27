import type { ISolvedKnot } from "./ISolvedKnot";

/**
 * Index a growing sequence of solved knots in solve order. Only read as far
 * as the question needs and keep the first answer at coincident moments.
 * The caller may append more knots between questions.
 */
export function solvedPrefix(solved: readonly ISolvedKnot[]) {
  let next = 0;
  let seen: Map<number, ISolvedKnot> | undefined;
  const solvedAt = (time: number): ISolvedKnot | undefined => {
    const known = seen?.get(time);
    if (known !== undefined) return known;
    while (next < solved.length) {
      const knot = solved[next++]!;
      const second = knot.second;
      if (seen?.has(second)) continue;
      (seen ??= new Map()).set(second, knot);
      if (time === second) return knot;
    }
    return undefined;
  };
  return { solved, solvedAt };
}
