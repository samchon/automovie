import type { Bounds } from "./Bounds";

/**
 * Seconds in which the push that carries a frame along its way is one smooth function.
 *
 * The push is the acceleration of the frame less gravity, metres per second squared.
 */
export interface IPushStretch {
  /** First second of the progress. */
  readonly from: number;

  /** Last second of the progress. */
  readonly to: number;

  /** Speed of the frame at both seconds. */
  readonly speeds: readonly [begin: number, end: number];

  /** A speed that the frame does not pass in these seconds. */
  readonly fastest: number;

  /** The three numbers of the push at a second and their rates. */
  readonly read: (
    second: number,
  ) => { readonly value: readonly number[]; readonly rate: readonly number[] };

  /** Greatest sizes of the push and of its derivatives between two seconds. */
  readonly bound: (from: number, to: number) => Bounds;
}
