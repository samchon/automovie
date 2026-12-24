import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHandShape,
  IAutoMovieMotionHumanPartHandSequence,
} from "@automovie/interface";

import { emblemDigits } from "./emblemDigits";

/** The digits of one hand take an emblem at one instant and keep it to another. */
export function emblemSequence<Instant extends string>(
  props: emblemSequence.IProps<Instant>,
): IAutoMovieMotionHumanPartHandSequence<Instant> {
  const { side, emblem, form, release, start, back } = props;
  const digits = emblemDigits(side, emblem);
  return {
    type: "handSequence",
    props: {
      side,
      ...(start === undefined ? {} : { start }),
      ...(back === undefined ? {} : { back }),
      keys: [
        { time: form, digits, stop: true },
        { time: release, digits, stop: true },
      ],
    },
  };
}

/** Companion types of {@link emblemSequence}. */
export namespace emblemSequence {
  export interface IProps<Instant extends string> {
    /** The hand that shows the emblem. */
    side: AutoMovieHumanSide;
    /** The emblem. */
    emblem: IAutoMovieMotionHumanHandShape.Emblem;
    /** The instant the shape is complete. */
    form: Instant;
    /** The instant the digits begin to leave it. */
    release: Instant;
    /** The instant the digits leave their entry angles; the act's start when absent. */
    start?: Instant;
    /** The instant the digits are back at their entry angles; they stay when absent. */
    back?: Instant;
  }
}
