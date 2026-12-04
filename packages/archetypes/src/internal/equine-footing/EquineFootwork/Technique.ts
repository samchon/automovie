import { AutoMovieArchetypeEquineBank } from "../../../animals/AutoMovieArchetypeEquineBank";
import { AutoMovieArchetypeEquineScramble } from "../../../animals/AutoMovieArchetypeEquineScramble";
import * as EquineJump from "../../equine-flight/EquineJump";
import * as EquineLateral from "../../equine-body-placement/EquineLateral";

import type { IReinBack } from "./IReinBack";
import type { ISlideStop } from "./ISlideStop";

/*
 * Admission and sample goals for individually authored equine footwork.
 */
/** Named equine film-animation technique on one trajectory leg. */
export type Technique =
  | IReinBack
  | ISlideStop
  | EquineLateral.Technique
  | EquineJump.Technique
  | AutoMovieArchetypeEquineBank.ISlide
  | AutoMovieArchetypeEquineScramble.IScramble;
