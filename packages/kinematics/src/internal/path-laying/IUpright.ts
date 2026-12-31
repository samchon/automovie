import type { IAutoMovieVector3 } from "@automovie/interface";

import type { Bounds } from "../path-playing/Bounds";

/** The outward direction of a surface along a way on it, over the parameter of the way. */
export interface IUpright {
  /** The unit direction and its change, as the piece holds them in which `toward` lies. */
  readonly read: (
    at: number,
    toward: number,
  ) => { readonly direction: IAutoMovieVector3; readonly change: IAutoMovieVector3 };

  /**
   * Greatest sizes of the direction and of its derivatives over the share of an interval that no
   * knot divides, or `null` when they have no bound there.
   */
  readonly bounds: (from: number, to: number) => Bounds | null;
}
