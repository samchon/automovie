import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import type { AutoMovieMotionHumanExpressive } from "../../templates/expression/expressive/AutoMovieMotionHumanExpressive";
import { EXPRESSIVE_FINGERSPELL } from "./EXPRESSIVE_FINGERSPELL";

/** Show each letter's handshape at its own cue, then restore the digits. */
export function expressiveFingerspell(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExpressive.IFingerspell>,
): ReturnType<(typeof EXPRESSIVE_FINGERSPELL)[AutoMovieHumanSide]> {
  const {
    side,
    letters,
    approach,
    recover,
  }: AutoMovieMotionHumanExpressive.IFingerspell = context.params;
  return EXPRESSIVE_FINGERSPELL[side](context, {
    timing: {
      phases: [
        { name: "approach", length: approach, fixed: true, event: false },
        ...letters.map(
          (
            { duration }: AutoMovieMotionHumanExpressive.ILetter,
            i: number,
          ): IAutoMovieMotionHumanPhases.IPhase => ({
            name: `letter.${i + 1}`,
            length: duration,
            fixed: true,
          }),
        ),
        { name: "spellingEnded", length: recover, fixed: true },
      ],
    },
    operands: [
      {
        type: "handSequence",
        props: {
          side,
          keys: [
            ...letters.map(
              (
                { digits }: AutoMovieMotionHumanExpressive.ILetter,
                i: number,
              ): IAutoMovieMotionHumanHand.ISequenceKey<string> => ({
                time: `letter.${i + 1}`,
                digits,
                stop: i === letters.length - 1,
              }),
            ),
            { time: "spellingEnded", digits: [], stop: true },
          ],
          back: "end",
        },
      },
    ],
    decisive: `letter.${letters.length}`,
  });
}
