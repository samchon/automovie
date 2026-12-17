import type { IAutoMovieMotionLegged } from "../entity/legged/IAutoMovieMotionLegged";

/** Immutable timing inputs for one generation of gait planning. */
export interface IAutoMovieMotionLeggedTimingBinding {
  /** The input category. */
  readonly type: "leggedTiming";

  /** Name in the binding environment. */
  readonly name: string;

  /** Revision of this binding. Advance it whenever an observed input changes. */
  readonly generation: number;

  /**
   * Owned timing inputs. The trajectory methods and all data they read
   * must remain stable for this generation and its returned readers.
   */
  readonly value: IAutoMovieMotionLegged.IProps<string, string, string>;
}
