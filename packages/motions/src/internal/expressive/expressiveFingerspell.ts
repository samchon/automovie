import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPartHandSequence,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanPhases,
  type AutoMovieMotionHumanAuthoring,
} from "../../primitives/human/authoring/index";
import type { AutoMovieMotionHumanExpressive } from "../../templates/expression/expressive/AutoMovieMotionHumanExpressive";
import { admitHumanEntryFreeHand } from "../action-entry/admitHumanEntryFreeHand";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { ILetterCue } from "./ILetterCue";
import { prepareSpellingHand } from "./prepareSpellingHand";
import { recoveryCuts } from "./recoveryCuts";

/**
 * Fingerspell an authored phrase with one already raised hand.
 */
export function expressiveFingerspell(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExpressive.IFingerspell>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { side, letters, approach, recover }: AutoMovieMotionHumanExpressive.IFingerspell = context.params;
  const hand: ReturnType<typeof admitHumanEntryFreeHand> = admitHumanEntryFreeHand(
    context,
    { side, axis: "side" },
  );
  if (!hand.success) return hand;
  const arrival: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "approach",
    approach,
    {
      kind: "range",
      minimum: 0,
      maximum: null,
      unit: "s",
      open: "minimum",
    },
  );
  if (!arrival.success) return arrival;
  const cues: readonly ILetterCue[] = letters.map(
    (letter: AutoMovieMotionHumanExpressive.ILetter, i: number): ILetterCue => ({
      ...letter,
      name: `letter.${i + 1}`,
    }),
  );
  const last: string = cues.at(-1)!.name;
  const timed: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<string>> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        {
          name: "approach",
          length: arrival.value,
          fixed: true,
          event: false,
        },
        ...cues.map(
          (
            { name, duration }: ILetterCue,
          ): IAutoMovieMotionHumanPhases.IPhase => ({
            name,
            length: duration,
            fixed: true,
          }),
        ),
        { name: "spellingEnded", length: recover, fixed: true },
      ],
    });
  if (!timed.success) return withContactWarnings(timed, hand, arrival);
  return withContactWarnings(prepareSpellingHand(context, {
    clocks: [timed.value],
    operands: [{
      type: "handSequence",
      get props(): IAutoMovieMotionHumanPartHandSequence["props"] {
        return {
          side,
          keys: [
            ...cues.map(
              (
                { name, digits }: ILetterCue,
              ): IAutoMovieMotionHumanHand.ISequenceKey<string> => ({
                time: name,
                digits,
                stop: name === last,
              }),
            ),
            { time: "spellingEnded", digits: [], stop: true },
          ],
          back: "end",
        };
      },
    }],
    decisive: last,
    get interrupts(): ReturnType<typeof recoveryCuts> {
      return recoveryCuts("spellingEnded");
    },
  }), hand, arrival, timed);
}
