import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanLexiconParams,
  IAutoMovieMotionHumanManipulate,
} from "@automovie/interface";
import { manipulate } from "../../handling/internal/manipulate";
import { manipulateHeld } from "../../handling/internal/manipulateHeld";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * Texting with a thumb. Over a carrier, give the sites in `contacts` and hold
 * the prop beforehand with the thumb free. A site without travel is pressed
 * on its surface. The carrier must yield the holding thumb. As a standalone
 * action the right thumb presses an unheld pad.
 *
 * One touch every 0.5 s at novice skill to 0.15 s at elite (`manipulate`, a
 * typing interval, provisional for thumbs) unless the contacts give their
 * times; texting.
 */
export const humanManipulateThumbText: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["manipulate"]["thumbText"]
> = AutoMovieMotionHumanActionRow.of(
  "thumbText",
  {
    ...manipulate,
    overlay: true,
    plan: (
      context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanManipulate.IParams>,
    ): IAutoMovieMotionHumanActionPlan =>
      context.carrier === undefined
        ? manipulate.plan(context)
        : manipulateHeld(context),
  },
  { hand: "right", digit: "thumb" },
);
