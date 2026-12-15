import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";

/**
 * An input read live at each sample: a partner, a moving support or a prop.
 * The evaluator reads it once a second sampled, and no track reads anything
 * else live.
 */
export interface IAutoMovieMotionHumanPreparedInput {
  /** The name tracks refer to it by, unique in the motion. */
  name: string;

  /** The frame read. */
  target: IAutoMovieMotionFrameTarget;

  /** Seconds the read lags the sample, 0 or more; 0 when absent. */
  delay?: number;
}
