import type { AutoMovieArchetypeEquineExpressionCue } from "../../animals/AutoMovieArchetypeEquineExpressionCue";

import type { EquineExpressionAdmissionFacing } from "./EquineExpressionAdmissionFacing";

/**
 * Any cue on the head channel.
 */
export type EquineExpressionAdmissionHeading =
  | EquineExpressionAdmissionFacing
  | AutoMovieArchetypeEquineExpressionCue.ICarriage;
