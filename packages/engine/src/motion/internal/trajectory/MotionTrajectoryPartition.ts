import type { IAutoMovieMotionTrajectoryPartition } from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../../../math/AutoMovieEngineKeyframeSearch";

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
  export function prepareEnd({
    start: t0,
    end: t1,
    leaves,
  }: IPartition): (start: number, proposed: number) => number {
    return (start: number, proposed: number): number => {
      if (start < t0 || start >= proposed || proposed > t1)
        throw new Error(
          "A trajectory partition query must lie inside its interval",
        );
      const index: number = place(leaves, start);
      if (leaves[index]?.start === start) return leaves[index].end;
      leaves.splice(index, 0, { start, end: proposed });
      return proposed;
    };
  }

  /*
   * Bisect the rejected interval until its duration meets the controller's
   * positive maximum step, or once when that is omitted. False means an invalid
   * reduction or exhausted strict midpoint.
   */
  export function prepareSplit({
    leaves,
  }: IPartition): (start: number, maximumStep?: number) => boolean {
    return (start: number, maximumStep?: number): boolean => {
      const index: number = place(leaves, start);
      const leaf: IAutoMovieMotionTrajectoryPartition.ILeaf | undefined =
        leaves[index];
      if (leaf?.start !== start) return false;
      const limit: number = maximumStep ?? (leaf.end - start) / 2;
      if (limit <= 0 || limit >= leaf.end - start) return false;
      do {
        const middle: number = start + (leaf.end - start) / 2;
        if (start >= middle || middle >= leaf.end) return false;
        leaves.splice(index + 1, 0, { start: middle, end: leaf.end });
        leaf.end = middle;
      } while (leaf.end - start > limit);
      return true;
    };
  }

  /*
   * Where an interval with the start stands, or would be inserted.
   */
  function place(
    leaves: readonly IAutoMovieMotionTrajectoryPartition.ILeaf[],
    start: number,
  ): number {
    return AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      leaves.length,
      (index: number): number => leaves[index]!.start,
    )(start);
  }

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
  export function prepareMotionTrajectoryPartition(
    t0: number,
    t1: number,
  ): MotionTrajectoryPartition.IPartition {
    if (t1 <= t0)
      throw new Error("A reusable trajectory partition needs a forward interval");
    return { start: t0, end: t1, leaves: [] };
  }
}
