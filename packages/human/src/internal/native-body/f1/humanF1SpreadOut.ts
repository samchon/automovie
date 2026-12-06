import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

/**
 * A family whose knots past `mouth`, and its closed end, are moved on along
 * its path by a distance: the section at `mouth` and every section before
 * it stay, and the change from it to the next knot's section is drawn over
 * that much more station. A cutter whose wall turns from its flared mouth
 * into its canal within a few millimetres is spread so it turns more gently.
 *
 * @param family The family.
 * @param mouth The station of the last knot that stays, mm.
 * @param mm The distance, mm.
 */
export function humanF1SpreadOut(
  family: IAutoMovieHumanConicLoft.IFamily,
  mouth: number,
  mm: number,
): IAutoMovieHumanConicLoft.IFamily {
  function moved(s: number): number {
    return s > mouth ? s + mm : s;
  }
  function end(
    tip: IAutoMovieHumanConicLoft.ITip | null,
  ): IAutoMovieHumanConicLoft.ITip | null {
    return tip === null
      ? null
      : { ...tip, from: moved(tip.from), tip: moved(tip.tip) };
  }
  return {
    ...family,
    knots: family.knots.map(moved),
    ...(family.tips === undefined
      ? {}
      : { tips: [end(family.tips[0]), end(family.tips[1])] }),
  };
}
