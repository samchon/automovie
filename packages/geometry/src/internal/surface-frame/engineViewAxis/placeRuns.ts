import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";
import type { IAutoMovieViewJointedPath } from "../../../geometry/solid/IAutoMovieViewJointedPath";

/** Place the straight run that the turns of an admitted path leave on each segment. */
export function placeRuns(
  { lengths, turns }: IAutoMovieViewJointedPath.IPath,
): IAutoMovieViewAxis.IRun[] {
  return lengths.map((length: number, i: number): IAutoMovieViewAxis.IRun => {
    const before: number = i >= 1 ? turns[i - 1]!.setback : 0;
    const after: number = i < turns.length ? turns[i]!.setback : 0;
    const start: number =
      i === 0 ? 0 : turns[i - 1]!.start + 2 * turns[i - 1]!.half;
    return {
      from: before,
      to: length - after,
      start,
      end: start + length - before - after,
    };
  });
}
