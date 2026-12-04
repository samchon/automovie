import { type resolvePianoScoreVoicing } from "./resolvePianoScoreVoicing";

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
