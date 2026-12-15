import { AutoMovieArchetypeEquineBank } from "../../animals/equine/AutoMovieArchetypeEquineBank";
import { AutoMovieArchetypeEquineScramble } from "../../animals/equine/AutoMovieArchetypeEquineScramble";
import type { EquineLateralTechnique } from "../equine-body-placement/EquineLateralTechnique";
import type { EquineJumpTechnique } from "../equine-flight/EquineJumpTechnique";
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
