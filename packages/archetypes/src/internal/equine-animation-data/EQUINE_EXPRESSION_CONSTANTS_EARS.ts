import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeEquineExpressionCue } from "../../animals/equine/AutoMovieArchetypeEquineExpressionCue";

/**
 * Each ear carriage's direction for the left ear in the rest model's space,
 * mirrored for the right: authored poses for EquiFACS EAD101 (forward), EAD104
 * (lateral, back) and EAD103 (pinned).
 */
export const EQUINE_EXPRESSION_CONSTANTS_EARS: Readonly<
  Record<AutoMovieArchetypeEquineExpressionCue.EarCarriage, IAutoMovieVector3>
> = {
  forward: { x: 0.15, y: 0.75, z: 0.65 },
  lateral: { x: 1, y: 0.45, z: 0 },
  droop: { x: 1, y: -0.15, z: 0.15 },
  back: { x: 0.3, y: 0.6, z: -0.75 },
  pinned: { x: 0.2, y: 0.2, z: -1 },
};
