import type { AutoMovieArchetypeEquineExpressionCue } from "../../animals/equine/AutoMovieArchetypeEquineExpressionCue";

/**
 * Each head carriage's neck and head pitch, degrees, positive lowering:
 * authored poses.
 */
export const EQUINE_EXPRESSION_CONSTANTS_CARRIAGES: Readonly<
  Record<
    AutoMovieArchetypeEquineExpressionCue.HeadCarriage,
    readonly [number, number]
  >
> = {
  doze: [25, 10],
  flehmen: [-10, -40],
  yawn: [5, -25],
};
