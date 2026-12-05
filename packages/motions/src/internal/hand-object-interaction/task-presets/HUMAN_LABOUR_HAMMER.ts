import type { IAutoMovieMotionHumanLabour } from "@automovie/interface";

/**
 * The hammer preset: a hammer swung 4 times, which at 2 Hz take 2 s
 * (the tool cycle's stock periods); building, repair. Spread into `useTool`'s
 * parameters; the `hammer` row of `HumanLabour` fixes these values.
 */
export const HUMAN_LABOUR_HAMMER: IAutoMovieMotionHumanLabour.IHammerPreset = {
  tool: "hammer",
  count: 4,
};
