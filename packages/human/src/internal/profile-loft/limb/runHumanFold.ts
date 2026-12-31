import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";

import type { IHumanFold } from "./IHumanFold";

/** Way of the lowest point of the fold from the middle of the body, as a share of half the hip breadth. Women have 0.41 to 0.45 and men 0.52. */
const LOWEST: number = 0.45;
/** The fold ends at this share, where the seat passes into the thigh without an edge. */
const END: number = 0.76;
/**
 * Rise of the fold beside its lowest point as a share of the way down from the seat, for the square of the way aside in
 * half hip breadths, to the cleft and outwards. ESTIMATE: on a way of 89 mm and a half breadth of 165 it is 10 at 17 mm from
 * the middle and 16 at 125.
 */
const RISE: { readonly inside: number; readonly outside: number } = {
  inside: 0.9,
  outside: 1.9,
};
/**
 * How the fold of the buttock runs round the thigh.
 *
 * Bands hold the skin to the sitting bone, so the fold is lowest and sharpest there. To the cleft and outwards it rises, and
 * outwards it opens until the seat runs down into the thigh. The front and the outer side have no fold.
 *
 * ESTIMATE: the lowest point follows from the surveys of Young 1983 and McConville 1980, the bands of the inner third from the
 * dissections of Da Rocha 2008. No source measures how much the fold rises.
 *
 * @param point Skin of the thigh at the fold.
 * @param bone Point of the thigh's bone at the seat, to the front.
 * @returns How far the fold lies over its lowest point as a share of the way from the seat, and how firmly it is held, up to 1.
 */
export function runHumanFold(
  { seat, scale = 1 }: Pick<IHumanFold, "seat" | "scale">, [left, ahead]: readonly [left: number, ahead: number], bone: number,
): { readonly rise: number; readonly held: number } {
  const behind: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(
    runHumanFold.BACK[0],
    runHumanFold.BACK[1],
    (bone - ahead) / (bone - seat.back),
  );
  if (behind === 0) return { rise: 0, held: 0 };
  const share: number = left / (scale * seat.outside);
  const aside: number = share - LOWEST;
  // Past its end nothing shows of the fold, and it comes back to the level of the side.
  const kept: number = behind * AutoMovieGeometryUnitStepOperations.smoothstepBetween(1, END, share);
  return {
    rise: (aside < 0 ? RISE.inside : RISE.outside) * aside * aside * kept,
    held: behind * AutoMovieGeometryUnitStepOperations.smoothstepBetween(END, LOWEST, share),
  };
}

export namespace runHumanFold {
  /** Default horizontal reach as a share of the lateral seat radius. */
  export const reach: number = END;
  /** Shares of the way from the bone to the hindmost skin over which the front and the sides pass into the back. */
  export const BACK: readonly [number, number] = [0.2, 0.7];
  /**
   * Shares of half the hip breadth over which the back goes in less and less, up to the end of the fold. ESTIMATE for adults and minors of
   * both sexes: it begins just inside the sitting bone (`LOWEST = 0.45`), where the fold is deepest, and fades out to the outer thigh.
   */
  export const RUN: readonly [number, number] = [0.38, 0.8];
}
