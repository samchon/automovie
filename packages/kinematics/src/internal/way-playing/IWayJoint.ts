import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** One joint of a way, first over its parameter and then over its seconds. */
export interface IWayJoint {
  /** Number of the body in the staging. */
  readonly body: number;

  /** Number of the coordinate in its rig. */
  readonly coordinate: number;

  /** Error allowed in the coordinate's own unit. */
  readonly tolerance: number;

  /** Rig limits in coordinate units per second and per second squared. */
  readonly speed?: number;
  readonly acceleration?: number;

  /** Value of the coordinate along the way. */
  readonly curve: IAutoMovieStagedCurve;
}
