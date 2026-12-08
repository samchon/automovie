import type { IAutoMovieMotionHumanComposed } from "@automovie/interface";

import type { IHeldDisplay } from "./IHeldDisplay";

/** A directly shown action's bound sample reader and its prepared held seconds. */
export interface IDisplayBinding<Sample> {
  /** The composed reader the binding was made for. */
  readonly read: IAutoMovieMotionHumanComposed["read"];

  /** The composed action's proven representative instant. */
  readonly representative: IAutoMovieMotionHumanComposed["representative"];

  /** The projected sample at a second. */
  readonly sample: (t: number) => Sample;

  /** Certified held seconds sampled once during preparation, immutable during playback. */
  readonly held: readonly IHeldDisplay<Sample>[];
}
