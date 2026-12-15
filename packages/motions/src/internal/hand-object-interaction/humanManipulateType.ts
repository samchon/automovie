import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";

import { AutoMovieMotionHumanActionRow } from "../../primitives/human/law/AutoMovieMotionHumanActionRow";
import { manipulateLaw } from "./manipulateLaw";

/*
 * Keyed contact sequences: the digits pressing the sites of a prop one after
 * another, each a row of `manipulate`. Register the ones a film uses
 * (`AutoMovieMotionHumanPerformance.IInput.laws`, `AutoMovieMotionHumanChain.extend`); `manipulate` itself is
 * registered with them.
 *
 * Register the separate write law to trace an authored planar stroke with a
 * held tool.
 */
/**
 * Touch typing: a text on a keyboard, both hands, each letter by the digit
 * the home-row chart assigns; one letter every 0.5 s at novice skill to 0.15
 * s at elite (manipulate, Salthouse 1986).
 */
export const humanManipulateType: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["manipulate"]["type"]
> = AutoMovieMotionHumanActionRow.of("type", manipulateLaw, { hand: "both" });
