import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/**
 * Follow a stretch of a joint path until each cubic meets the pose at its middle.
 * The left endpoint supplies the initial pose of each solve. Keep the best fit on
 * exhaustion and identify the first interval that could not be resolved.
 */
export function divideWay(
  first: divideWay.IStop,
  last: divideWay.IStop,
  solve: (
    at: number,
    side: AutoMovieCompilerSide,
    near: IAutoMovieResolvedPose,
  ) => IAutoMovieStagingResult<divideWay.IStop>,
  meets: (stretch: divideWay.Stretch, middle: divideWay.IStop) => boolean,
): IAutoMovieStagingResult<{
  readonly stretches: readonly divideWay.Stretch[];
  readonly undecided: readonly [number, number] | null;
}> {
  const stretches: divideWay.Stretch[] = [];
  const pending: (readonly [divideWay.IStop, number])[] = [[last, HALVINGS]];
  let from = first;
  let undecided: readonly [number, number] | null = null;
  while (pending.length > 0) {
    const [to, left] = pending.pop()!;
    const stretch: divideWay.Stretch = [from, to];
    const at = (from.at + to.at) / 2;
    if (from.at < at && at < to.at) {
      const middle = solve(at, "right", from.pose);
      if (!middle.success) return middle;
      if (!meets(stretch, middle.value)) {
        if (left > 0) {
          pending.push([to, left - 1], [middle.value, left - 1]);
          continue;
        }
        undecided ??= [from.at, to.at];
      }
    } else undecided ??= [from.at, to.at];
    stretches.push(stretch);
    from = to;
  }
  return { success: true, value: { stretches, undecided } };
}

export namespace divideWay {
  /** A pose and its rates with respect to the path parameter. */
  export interface IStop {
    readonly at: number;
    readonly pose: IAutoMovieResolvedPose;
  }

  /** Endpoints of one cubic per joint. */
  export type Stretch = readonly [first: IStop, last: IStop];
}

/** Ten halvings leave less than a thousandth of the source interval. */
const HALVINGS = 10;
