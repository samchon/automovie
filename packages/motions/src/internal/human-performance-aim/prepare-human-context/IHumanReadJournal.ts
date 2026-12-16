import type {
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

/**
 * The live reads of one placed preparation, kept for its settlement: what
 * each read of another performer and each prop frame gave.
 */
export interface IHumanReadJournal {
  /**
   * The reader of another performer whose bones, root and posture reads are
   * journaled.
   */
  performer: (
    subject: string,
    reader: IAutoMovieMotionHumanPerformerReader,
  ) => IAutoMovieMotionHumanPerformerReader;

  /**
   * The reader of a prop whose frame reads are journaled; any other read
   * through it gives the journal up.
   */
  prop: <Reader extends IAutoMovieMotionHumanPropReader>(
    subject: string,
    reader: Reader,
  ) => Reader;

  /** Give the journal up: the preparation read an input it cannot read again. */
  forgo: () => void;

  /**
   * Close the journal and take its check: whether every journaled read still
   * gives the value it gave, without a finding. None once the journal was
   * given up.
   */
  recheck: () => (() => boolean) | undefined;
}
