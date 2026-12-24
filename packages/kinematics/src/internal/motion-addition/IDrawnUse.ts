import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** What a manner draws for one coordinate, over the seconds of the manner. */
export interface IDrawnUse {
  /** Number of the body. */
  readonly body: number;

  /** Number of the coordinate in the body's rig. */
  readonly coordinate: number;

  /** The deviation in the unit of the coordinate. */
  readonly curve: IAutoMovieStagedCurve;
}
