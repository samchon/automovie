import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

/**
 * Translate every station and tip coordinate strictly beyond `mouthStationMm`
 * forward along the family's longitudinal axis by `spreadMm >= 0`.
 *
 * Mathematical basis (`Derived` axial reparameterization):
 * - Preserves all cross-section shapes and stations `<= mouthStationMm`
 *   identically while widening the first post-mouth longitudinal interval
 *   `(mouthStationMm, s_next]` by `spreadMm`, reducing the longitudinal flare
 *   curvature `|dr/ds|` across a sharply turning orifice wall.
 * - Strictly preserves knot ordering for any `spreadMm >= 0`.
 */
export function stretchHumanCutterMouth(
  family: IAutoMovieHumanConicLoft.IFamily,
  mouthStationMm: number,
  spreadMm: number,
): IAutoMovieHumanConicLoft.IFamily {
  if (spreadMm < 0)
    throw new Error("cutter mouth spread must be non-negative");
  function moved(s: number): number {
    return s > mouthStationMm ? s + spreadMm : s;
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
