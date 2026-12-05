import { AutoMovieArchetypeEquineBank } from "../../animals/AutoMovieArchetypeEquineBank";
import { AutoMovieArchetypeEquineScramble } from "../../animals/AutoMovieArchetypeEquineScramble";
import type { EquineJumpTechnique } from "../equine-flight/EquineJumpTechnique";
import type { EquineLateralTechnique } from "../equine-body-placement/EquineLateralTechnique";

import type { IEquineFootworkReinBack } from "./IEquineFootworkReinBack";
import type { IEquineFootworkSlideStop } from "./IEquineFootworkSlideStop";

/*
 * Admission and sample goals for individually authored equine footwork.
 */
/** Named equine film-animation technique on one trajectory leg. */
export type EquineFootworkTechnique =
  | IEquineFootworkReinBack
  | IEquineFootworkSlideStop
  | EquineLateralTechnique
  | EquineJumpTechnique
  | AutoMovieArchetypeEquineBank.ISlide
  | AutoMovieArchetypeEquineScramble.IScramble;
