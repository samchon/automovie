import type { IMotionKey } from "../internal/motion-keys/IMotionKey";
import { chooseMotionKeys } from "../internal/motion-keys/chooseMotionKeys";
import { readMotionKeys } from "../internal/motion-keys/readMotionKeys";
import { selectMotionKeys } from "../internal/motion-keys/selectMotionKeys";
import { solveMotionKeys } from "../internal/motion-keys/solveMotionKeys";

/** Keys for a value that is cheap to blend and costly to solve at every pose. */
export namespace AutoMovieGeometryMotionKeys {
  /**
   * Solve a motion only where straight lines between keys would miss its value.
   *
   * Supply one list of numbers per pose in even steps. A pose between two steps
   * is a fraction. `miss` tells how far a value lies from the line between two
   * others, as a norm of the difference in the unit of the tolerance.
   *
   * The solved values only suggest that a line stays within the tolerance between
   * them. To prove it, supply a `bound`: the most that the value can miss the line
   * between its own values at two poses anywhere between them, with the rounding of
   * `solve` and `miss`. Return Infinity where nothing useful is proved. A larger
   * finite bound prompts refinement down to the pose step. Within a step,
   * a decreasing bound can prompt further solves down to a sixteenth of a
   * step. A bound that stops decreasing leaves the estimate to guide these
   * solves. A span of constant guides and signals can stay unproved with only
   * its ends solved. A key is `certified`
   * where the bound proves the whole line from the key before. The bound is asked only
   * for two poses whose values are solved, so it may read what `solve` learned there.
   * The poses only guide the search. If they leave out a number on which the value
   * depends, equal poses prove nothing, and the bound has to account for that number.
   *
   * The value itself cannot show an event that begins and ends between two solved
   * poses. Give one list of `signals` per pose, all of one length, whose numbers rise
   * or dip where such an event may be, and stay exactly equal where nothing happens.
   * A signal can prompt an interior solve even when all guiding poses agree.
   * A bound that proves the whole gap makes these interior solves unnecessary.
   * Use {@link read} to evaluate the result within tolerance even on unproved lines.
   */
  export function select<T>(
    poses: readonly Float64Array[],
    solve: (pose: number) => T,
    miss: (from: T, to: T, share: number, solved: T) => number,
    tolerance: number,
    signals?: readonly Float64Array[],
    bound?: (from: number, to: number) => number,
  ): IMotionKey<T>[] {
    return selectMotionKeys(poses, solve, miss, tolerance, signals, bound);
  }

  /**
   * Select the same keys while several values are solved at once.
   *
   * `needed` resolves once the choice asks for the pose. `found` receives each
   * key in order once nothing can change it. Keep this order for {@link read}.
   */
  export function solve<T>(
    poses: readonly Float64Array[],
    solve: (pose: number, needed: Promise<void>) => Promise<T>,
    miss: (from: T, to: T, share: number, solved: T) => number,
    tolerance: number,
    lanes: number,
    found: (key: IMotionKey<T>) => void,
    signals?: readonly Float64Array[],
    bound?: (from: number, to: number) => number,
  ): Promise<void> {
    return solveMotionKeys(poses, solve, miss, tolerance, lanes, found, signals, bound);
  }

  /**
   * Read the ordered keys of {@link select} or {@link solve} at an arbitrary pose.
   * Retain every key in order, since each certificate covers only its incoming line.
   * Supply the straight blend measured by `miss` and the same law that generated
   * the keys. The law is evaluated once at the requested pose on an unproved
   * line or outside the domain. It can return a promise for an asynchronous solve.
   */
  export function read<T, Result extends T | Promise<T>>(
    keys: readonly IMotionKey<T>[],
    pose: number,
    blend: (from: T, to: T, share: number) => T,
    solve: (pose: number) => Result,
  ): T | Result {
    return readMotionKeys(keys, pose, blend, solve);
  }

  /** The text of the program that chooses, which names a stored choice. */
  export function describe(): string {
    return chooseMotionKeys.toString();
  }
}
