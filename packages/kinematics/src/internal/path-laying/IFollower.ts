import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IUpright } from "./IUpright";

/** A frame that follows a way. */
export interface IFollower {
  /** From the frame's left, upright and forward axes to its own. */
  readonly own: IAutoMovieQuaternion;

  /** Whether it goes backward at a parameter, so that it faces against the way. */
  readonly backward: (at: number) => boolean;

  /** The up direction of the way at each of its places, or `null` for `+Y` everywhere. */
  readonly up: IUpright | null;
}
