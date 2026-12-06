import type { IAutoMovieMotionHumanComposed } from "@automovie/interface";

import type { IHeldDisplay } from "./IHeldDisplay";

/** A directly shown action's bound sample reader and its held seconds. */
export interface IDisplayBinding<Sample> {
  /** The composed reader the binding was made for. */
  readonly read: IAutoMovieMotionHumanComposed["read"];

  /** The composed action's proven representative instant. */
  readonly representative: IAutoMovieMotionHumanComposed["representative"];

  /** The projected sample at a second. */
  readonly sample: (t: number) => Sample;

  /** The still opening and the action's own held endpoint, once read. */
  readonly held: [IHeldDisplay<Sample> | undefined, IHeldDisplay<Sample> | undefined];
}
