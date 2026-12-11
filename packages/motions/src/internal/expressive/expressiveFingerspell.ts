import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPhases,
} from "../../authoring/index";
import type { AutoMovieMotionHumanExpressive } from "../../expressive/AutoMovieMotionHumanExpressive";
import type { ILetterCue } from "./ILetterCue";
import { recoveryCuts } from "./recoveryCuts";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/**
 * Fingerspell an authored phrase with one already raised hand.
 */
export function expressiveFingerspell(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExpressive.IFingerspell>,
): IAutoMovieMotionHumanPrepared {
  const { side, letters, approach, recover } = context.params;
  AutoMovieMotionHumanEntry.free(context, { side, axis: "side" });
  const cues: readonly ILetterCue[] = letters.map(
    (letter: AutoMovieMotionHumanExpressive.ILetter, i: number): ILetterCue => ({
      ...letter,
      name: `letter.${i + 1}`,
    }),
  );
  const last: string = cues.at(-1)!.name;
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "approach",
          length: HumanMotionBound.above(
            "approach", approach, 0, "s",
          ),
          fixed: true,
          event: false,
        },
        ...cues.map(
          ({ name, duration }: ILetterCue): IAutoMovieMotionHumanPhases.IPhase => ({
            name,
            length: duration,
            fixed: true,
          }),
        ),
        { name: "spellingEnded", length: recover, fixed: true },
      ],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanHand.sequence(context, {
        phases,
        side,
        keys: [
          ...cues.map(
            ({ name, digits }: ILetterCue): IAutoMovieMotionHumanHand.ISequenceKey<string> => ({
              time: name,
              digits,
              stop: name === last,
            }),
          ),
          { time: "spellingEnded", digits: [], stop: true },
        ],
        back: "end",
      }),
    ],
    family: "fingerspell",
    decisive: last,
    interrupts: recoveryCuts("spellingEnded"),
  });
}
