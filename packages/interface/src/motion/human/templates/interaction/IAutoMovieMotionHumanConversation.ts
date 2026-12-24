/**
 * The turns of a conversation, which its gaze follows.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanConversation {
  /** One speaking turn. */
  export interface ITurn {
    /** The speaker's subject id. */
    speaker: string;

    /** Film second the turn starts. */
    start: number;

    /** Film second the turn ends. */
    end: number;

    /**
     * Nonempty id unique among these turns. With an anchor, the participant's
     * glance durations and aversions replay independently of edits to other
     * turns. Turns without anchors share the participant's sequential stream.
     *
     * @minLength 1
     */
    anchor?: string;
  }

  /** One speaking span with an explicitly addressed participant. */
  export interface IGroupTurn extends ITurn {
    /** The subject id of the addressee. */
    addressee: string;
  }
}
