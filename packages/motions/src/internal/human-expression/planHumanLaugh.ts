import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { LAUGH_PREPARE } from "./LAUGH_PREPARE";
import { compileVocalEffort } from "./compileVocalEffort";

/**
 * Laugh in six successive pulses of the jaw, chest and shoulders.
 *
 * The head lifts before `voice`. The six `note` events mark the peaks of
 * the pulses, each timed by the repeat command within a 1.26 s window.
 * Provine and Yong (1991) measured 210–218 ms between laugh notes. The
 * angles, number of notes and entry and recovery times are provisional.
 * A cut to `stand` or `gesture` opens at `recover`.
 *
 * @param context The occurrence and its entry support.
 * @returns The visible laugh with seeded pulses and `voice` as its cue for sound.
 * @see https://doi.org/10.1111/j.1439-0310.1991.tb00298.x
 */
export const planHumanLaugh: (
  context: IAutoMovieMotionHumanActionContext,
) => ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> = compileVocalEffort(
  "laugh",
  { rise: LAUGH_PREPARE, hold: 1.26, angles: { head: [-6, 0, 0] } },
  [
    {
      type: "of",
      props: {
        start: "voice",
        end: "recover",
        count: 6,
        envelope: "sine2",
        events: "note",
        stroke: {
          type: "joint",
          angles: {
            jaw: [15, 0, 0],
            chest: [4, 0, 0],
            leftShoulder: [0, 3, 0],
            rightShoulder: [0, 3, 0],
          },
        },
      },
    },
  ],
);
