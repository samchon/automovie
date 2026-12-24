import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHandShape,
} from "@automovie/interface";

/** The emblems in which one digit rests on another of the same hand. */
export const EMBLEM_DIGIT_CONTACTS: Readonly<
  Partial<
    Record<
      IAutoMovieMotionHumanHandShape.Emblem,
      readonly {
        readonly digit: IAutoMovieMotionHumanHand.DigitSurface;
        readonly on: IAutoMovieMotionHumanHand.DigitSurface;
      }[]
    >
  >
> = {
  ok: [{ digit: "indexTip", on: "thumbTip" }],
  crossed: [{ digit: "middlePad", on: "indexPad" }],
  fingerHeart: [{ digit: "thumbPad", on: "indexPad" }],
  snap: [{ digit: "middlePad", on: "thumbPad" }],
  moneyRub: [
    { digit: "thumbPad", on: "indexPad" },
    { digit: "middlePad", on: "thumbPad" },
  ],
  chefKiss: [
    { digit: "indexTip", on: "thumbTip" },
    { digit: "middleTip", on: "thumbTip" },
    { digit: "ringTip", on: "thumbTip" },
    { digit: "littleTip", on: "thumbTip" },
  ],
};
