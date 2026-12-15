import type { IAutoMovieMotionHumanUseTool } from "../templates/interaction/IAutoMovieMotionHumanUseTool";

/**
 * Open parameters of the upperTool lexicon family, keyed by each runtime export
 * name.
 */
export interface IAutoMovieMotionHumanLexiconUpperToolParams {
  /**
   * `useTool` working with a `hammer`: `count` strikes at 2 Hz on its work
   * site, a world point included.
   */
  toolHammer: Omit<IAutoMovieMotionHumanUseTool.IParams, "tool">;

  /** `useTool` working with a `saw`: `count` strokes at 2 Hz. */
  toolSaw: Omit<IAutoMovieMotionHumanUseTool.IParams, "tool">;

  /**
   * `useTool` working with a `stir`: `count` circles inside a vessel. The work
   * site must be the vessel's `inside` role; a world point or its `rim` is
   * refused, although it shares the hammer's law.
   */
  toolStir: Omit<IAutoMovieMotionHumanUseTool.IParams, "tool">;

  /** `useTool` working with a `screwdriver`. */
  toolScrewdriver: Omit<IAutoMovieMotionHumanUseTool.IParams, "tool">;
}
