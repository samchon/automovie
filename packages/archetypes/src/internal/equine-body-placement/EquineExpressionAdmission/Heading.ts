import type { AutoMovieArchetypeEquineExpressionCue } from "../../../animals/AutoMovieArchetypeEquineExpressionCue";

import type { Facing } from "./Facing";

/**
 * Any cue on the head channel.
 */
export type Heading =
  | Facing
  | AutoMovieArchetypeEquineExpressionCue.ICarriage;
