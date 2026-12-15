import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";

import { AutoMovieMotionHumanActionRow } from "../../primitives/human/law/AutoMovieMotionHumanActionRow";
import { manipulateLaw } from "./manipulateLaw";

/**
 * Playing a keyboard instrument: both hands, each note's digit by the
 * fingering that keeps the hands still unless the score names it. One note
 * every 0.5 s at novice skill to 0.15 s at elite (manipulate,
 * Salthouse 1986, a typing interval used for want of a measured piano one:
 * provisional) unless the notes give their times (`at`); playing a piece.
 */
export const humanManipulatePlay: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["manipulate"]["play"]
> = AutoMovieMotionHumanActionRow.of("play", manipulateLaw, { hand: "both" });
