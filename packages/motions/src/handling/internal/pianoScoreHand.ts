import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";

import { prepareMotionIntervalProgress } from "../../compose/internal/prepareMotionIntervalProgress";
import { type resolvePianoScoreVoicing } from "./resolvePianoScoreVoicing";

/*
 * Find the current voicing or the destination of the hand's transport.
 */
export function preparePianoScoreHand(
  timeline: readonly resolvePianoScoreVoicing.Voicing[],
  returnAt: number,
): (t: number) => pianoScoreHand.ISample {
  const final: resolvePianoScoreVoicing.Voicing = timeline.at(-1)!;
  const firstAt: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      timeline.length,
      (index: number): number => timeline[index]!.score.end,
    );
  const transports: readonly ((t: number) => number)[] = timeline.map(
    (note, index) =>
      prepareMotionIntervalProgress(
        timeline[index - 1]?.score.end ?? 0,
        note.score.start,
      ),
  );
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): pianoScoreHand.ISample => {
    if (t > final.score.end && returnAt > final.score.end) {
      const ratio: number = (t - final.score.end) / (returnAt - final.score.end);
      return {
        index: timeline.length - 1,
        note: final,
        previous: undefined,
        transport: 1 - share(Math.min(1, ratio)),
      };
    }

    const first: number = Math.min(firstAt(t), timeline.length - 1);
    const note: resolvePianoScoreVoicing.Voicing = timeline[first]!;
    const previous: resolvePianoScoreVoicing.Voicing | undefined =
      timeline[first - 1];
    const transport: number = transports[first]!(t);
    return { index: first, note, previous, transport };
  };
}

/*
 * `pianoScoreHand` and its records.
 */
export namespace pianoScoreHand {
  /*
   * One hand's position on its voicing and the preceding transport.
   */
  export interface ISample {
    /*
     * The place of the voicing the hand plays or travels to in the timeline.
     */
    index: number;

    /*
     * The voicing the hand plays or travels to.
     */
    note: resolvePianoScoreVoicing.Voicing;

    /*
     * The voicing before it, none for the first.
     */
    previous: resolvePianoScoreVoicing.Voicing | undefined;

    /*
     * The hand's transport from the previous voicing, a share in [0, 1].
     */
    transport: number;
  }
}
