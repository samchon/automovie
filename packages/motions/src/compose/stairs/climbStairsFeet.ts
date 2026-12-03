import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

import { prepareMotionIntervalLinear } from "../internal/prepareMotionIntervalLinear";
import type { IClimbStairsPrintsEntry } from "./climbStairsPrints";

/*
 * Prepare each stair foot's timed swings and select its active interval.
 * Parameter prints: The ordered footprints and their steps for each side.
 * Parameter swings: Each foot's clearance-path builder for two consecutive
 * footprints.
 * Returns: Each foot at any action second.
 */
export function prepareClimbStairsFeet(
  prints: Readonly<
    Record<AutoMovieHumanSide, readonly IClimbStairsPrintsEntry[]>
  >,
  swings: Readonly<Record<AutoMovieHumanSide, IClimbStairsFeetSwing>>,
): Record<AutoMovieHumanSide, (t: number) => IClimbStairsFeetFoot> {
  return {
    left: prepareFoot(prints.left, swings.left),
    right: prepareFoot(prints.right, swings.right),
  };
}

/*
 * One foot over its stances and swings.
 */
function prepareFoot(
  prints: readonly IClimbStairsPrintsEntry[],
  swing: IClimbStairsFeetSwing,
): (t: number) => IClimbStairsFeetFoot {
  const intervals: IInterval[] = prints.flatMap(
    ({ print, move }: IClimbStairsPrintsEntry, index: number): IInterval[] => {
      if (move === undefined) return [];
      const from: IAutoMovieMotionHumanFoot.IPlacement =
        prints[index - 1]!.print.placement;
      return [
        {
          start: move.start,
          end: move.end,
          standing: { placement: from, print: index - 1 },
          ratio: prepareMotionIntervalLinear(move.start, move.end),
          swing: swing(from, print.placement),
        },
      ];
    },
  );
  const landed: IClimbStairsFeetFoot = {
    placement: prints.at(-1)!.print.placement,
    print: prints.length - 1,
  };
  const after: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      intervals.length,
      (index: number): number => intervals[index]!.end,
    );
  return (t: number): IClimbStairsFeetFoot => {
    const interval: IInterval | undefined = intervals[after(t)];
    if (interval === undefined) return landed;
    if (t < interval.start) return interval.standing;
    return { placement: interval.swing(interval.ratio(t)) };
  };
}

/*
 * The swing between a foot's two placements, read at its ratio in [0, 1].
 */
export type IClimbStairsFeetSwing = (
  from: IAutoMovieMotionHumanFoot.IPlacement,
  to: IAutoMovieMotionHumanFoot.IPlacement,
) => (ratio: number) => IAutoMovieMotionHumanFoot.IPlacement;

/*
 * A foot at a second.
 */
export interface IClimbStairsFeetFoot {
  /*
   * Where it is.
   */
  placement: IAutoMovieMotionHumanFoot.IPlacement;

  /*
   * The index of the print it bears on; none while it swings.
   */
  print?: number;
}

/*
 * A swing and the stance before it.
 */
interface IInterval {
  start: number;
  end: number;
  standing: IClimbStairsFeetFoot;
  ratio: (t: number) => number;
  swing: (ratio: number) => IAutoMovieMotionHumanFoot.IPlacement;
}
