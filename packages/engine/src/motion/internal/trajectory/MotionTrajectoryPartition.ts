import type { IAutoMovieMotionTrajectoryPartition } from "@automovie/interface";

/*
 * Own the exact time partition reused by integrations over one unchanged
 * physical history. A new interval follows the controller's actual proposal; a
 * rejected interval is bisected down to the controller's proposed reduction.
 * Subsequent trials replay those same numeric endpoints and still perform every
 * local and dense physical error check. No state, rate or admitted error is
 * reused.
 * Parameter t0: The finite first second.
 * Parameter t1: The finite last second, after t0.
 * Returns: The partition, with no interval yet.
 * For an invalid interval or a lookup outside its owned span.
 */
export function MotionTrajectoryPartition(
  t0: number,
  t1: number,
): MotionTrajectoryPartition.IPartition {
  if (t1 <= t0)
    throw new Error("A reusable trajectory partition needs a forward interval");
  return { t0, t1, leaves: [] };
}

/*
 * The mutable time-mesh owner passed only between one shooting solve's trials.
 */
export namespace MotionTrajectoryPartition {
  /*
   * The interface contract (`IAutoMovieMotionTrajectoryPartition.IPartition`).
   */
  export type IPartition = IAutoMovieMotionTrajectoryPartition.IPartition;

  /*
   * An existing interval's exact end, or the controller's new proposal, which
   * becomes its end.
   */
  export function end(
    { t0, t1, leaves }: IPartition,
    start: number,
    proposed: number,
  ): number {
    if (start < t0 || start >= proposed || proposed > t1)
      throw new Error(
        "A trajectory partition query must lie inside its interval",
      );
    const at: number = place(leaves, start);
    if (leaves[at]?.start === start) return leaves[at].end;
    leaves.splice(at, 0, { start, end: proposed });
    return proposed;
  }

  /*
   * Bisect the rejected interval until its duration meets the controller's
   * positive maximum step, or once when that is omitted. False means an invalid
   * reduction or exhausted strict midpoint.
   */
  export function split(
    { leaves }: IPartition,
    start: number,
    maximumStep?: number,
  ): boolean {
    const at: number = place(leaves, start);
    const leaf: IAutoMovieMotionTrajectoryPartition.ILeaf | undefined =
      leaves[at];
    if (leaf?.start !== start) return false;
    const limit: number = maximumStep ?? (leaf.end - start) / 2;
    if (limit <= 0 || limit >= leaf.end - start) return false;
    do {
      const middle: number = start + (leaf.end - start) / 2;
      if (start >= middle || middle >= leaf.end) return false;
      leaves.splice(at + 1, 0, { start: middle, end: leaf.end });
      leaf.end = middle;
    } while (leaf.end - start > limit);
    return true;
  }

  /*
   * Where an interval with the start stands, or would be inserted.
   */
  function place(
    leaves: readonly IAutoMovieMotionTrajectoryPartition.ILeaf[],
    start: number,
  ): number {
    let low: number = 0;
    let high: number = leaves.length;
    while (low < high) {
      const middle: number = (low + high) >> 1;
      if (leaves[middle]!.start < start) low = middle + 1;
      else high = middle;
    }
    return low;
  }
}
