import type { IAutoMovieStagingCurve } from "../term/IAutoMovieStagingCurve";

/** A curve given by keys. */
export interface IAutoMovieStagingAdditionKeys {
  /** The variant. */
  readonly type: "keys";

  /** The curve. */
  readonly curve: IAutoMovieStagingCurve;
}
