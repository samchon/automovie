import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieDirections,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
  IAutoMovieStagingScalar,
} from "@automovie/interface";

import { AutoMovieKinematicsNumberWriting } from "../../services/AutoMovieKinematicsNumberWriting";
import { placesOfHold } from "../contact-resting/placesOfHold";
import { standCurve } from "../curve-writing/standCurve";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { IAskedDirection } from "./IAskedDirection";

/**
 * Read what a relation asks of each direction between its frames, also of those that change or are bounded.
 *
 * @param seconds The second of each moment.
 * @param had Gives the six numbers with which the relation begins. It is asked only where one is kept.
 */
export function askDirections(
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
  relation: number,
  had: () => Float64Array,
): readonly IAskedDirection[] {
  const hold: AutoMovieResolvedNumbers<IAutoMovieDirections> = placesOfHold(
    staging,
    relation,
  );
  const { moments } = staging.statements[relation]!;
  const { start, end }: IAutoMovieMotionInterval = statementInterval(
    staging,
    seconds,
    relation,
  );
  const interval: IAutoMovieMotionInterval = {
    start,
    end: end > start ? end : start + 1,
  };
  // Both moments of the interval stand before those of the directions.
  let next: number = 2;
  /** Write a number over time, whose keys have the next moments of the statement. */
  function write(
    scalar: AutoMovieResolvedNumbers<IAutoMovieStagingScalar> | undefined,
  ): IAutoMovieStagedCurve | null {
    if (scalar === undefined) return null;
    if (typeof scalar === "number")
      return standCurve("scalar", [scalar], interval);
    const keys: readonly number[] = Array.from(
      moments.subarray(next, (next += scalar.keys.length)),
      (moment) => seconds[moment]!,
    );
    return AutoMovieKinematicsNumberWriting.write({
      scalar,
      seconds: keys,
      interval,
    });
  }
  return AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.flatMap((
    name,
    index,
  ): readonly IAskedDirection[] => {
    const axis = index as IAskedDirection["axis"];
    const direction = hold[name];
    if (direction === undefined)
      return [{ axis, still: 0, least: null, most: null }];
    if (direction.type === "open") return [];
    if (direction.type === "bounded") {
      const least: IAutoMovieStagedCurve | null = write(direction.least);
      const most: IAutoMovieStagedCurve | null = write(direction.most);
      return least === null && most === null ? [] : [{ axis, still: null, least, most }];
    }
    if (direction.type === "held") {
      if (typeof direction.value === "number")
        return [{ axis, still: direction.value, least: null, most: null }];
      const value: IAutoMovieStagedCurve | null = write(direction.value);
      // Where none of its keys ever comes it stays at the first one.
      return [{ axis, still: value === null ? direction.value.keys[0]!.value : null, least: value, most: value }];
    }
    if (direction.at !== undefined) ++next;
    return [{ axis, still: had()[index]!, least: null, most: null }];
  });
}
