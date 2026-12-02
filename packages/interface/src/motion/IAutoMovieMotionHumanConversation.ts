/** The turns of a conversation, which its gaze follows. */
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
     */
    anchor?: string;
  }
}
