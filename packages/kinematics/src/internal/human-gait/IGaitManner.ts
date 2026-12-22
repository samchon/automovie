import type {
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieMotionManner,
} from "@automovie/interface";

/** What a style and a manner change in the steps, never in the pose. */
export interface IGaitManner {
  /** The speed as `v^2 / (g l)`, `l` the hip height. */
  froude: number;

  /**
   * One foot's swing in step periods. Both feet bear for `1 - swing` of a step;
   * above 1 the body flies for `swing - 1` of it, as in a run.
   */
  swing: number;

  /** The step length as a multiple of the speed's own; 1 when absent. */
  stride?: number;

  /** The distance between both feet's lines in stride, hip heights. */
  width?: number;

  /** The share of a hip's usable twist one step of a turn takes; 1 when absent. */
  turn?: number;

  /** The multiple of a walk's own variation in step time; 1 when absent. */
  unevenness?: number;

  /** Whether the cadence is called, so no step varies; `false` when absent. */
  called?: boolean;

  limp?: IAutoMovieMotionHumanWalkGait.ILimp;

  manner?: Pick<IAutoMovieMotionManner, "pace" | "effort">;
}
