import type { IAutoMovieStagingNumber } from "./number/IAutoMovieStagingNumber";

/** One coordinate of a named body with its value. */
export interface IAutoMovieStagingValue {
  /** Joint, share or channel of the body's rig. */
  readonly of: string;

  /** Axis of a joint with several, or `x`, `y` or `twist` of a ball. */
  readonly axis?: string;

  /** Its value, in its own unit. */
  readonly value: IAutoMovieStagingNumber;

  /**
   * Its rate per second at that moment. Absent, the rate follows from the
   * neighbouring values.
   */
  readonly rate?: IAutoMovieStagingNumber;

  /**
   * Value and rate per second just before a keyed change. The ordinary fields
   * apply from the key on. Absent, the value joins continuously.
   */
  readonly incoming?: {
    readonly value: number;
    readonly rate: number;
  };
}
