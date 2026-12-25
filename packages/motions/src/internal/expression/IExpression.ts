import type { IShown } from "./IShown";

/** A face that comes, stays and goes. */
export interface IExpression {
  /** Share of the weights that shows. */
  readonly intensity: number;

  /** Seconds in which it comes, for which it stays besides its blinks, and in which it goes. */
  readonly times: readonly [rise: number, hold: number, leave: number];

  /** The weights at full intensity. */
  readonly shows: IShown;

  /** Degrees of joints that go with it. */
  readonly turns?: IShown;

  /** What comes some seconds after the rest and goes some seconds after it. */
  readonly follow?: { readonly lag: number; readonly linger: number; readonly shows: IShown };

  /** Blinks in the middle of its stay, which they lengthen. */
  readonly blinks?: IExpression.IBlinks | undefined;
}
export namespace IExpression {
  /** Lids that close and open some times. */
  export interface IBlinks {
    readonly count: number;

    /** Seconds of open eyes between two. */
    readonly gap: number;

    /** Seconds in which they close, are shut and open. */
    readonly close: number;
    readonly dwell: number;
    readonly open: number;
  }
}
