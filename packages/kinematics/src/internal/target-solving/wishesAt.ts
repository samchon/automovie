import type {
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { prepareActivity } from "../frame-moving/prepareActivity";
import type { keyedAt } from "../joint-keeping/keyedAt";
import { wishedValue } from "./wishedValue";

/**
 * List the goals and the rows of keys that count at a second.
 *
 * The strongest comes first, and among equal ones the first that is stated.
 */
export function wishesAt(
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
  second: number,
): {
  readonly ordered: readonly IAutoMovieResolvedStatement[];
  value(body: number, coordinate: number): number | null;
} {
  const activity: ReturnType<typeof prepareActivity> = prepareActivity(staging, seconds);
  const ordered: readonly IAutoMovieResolvedStatement[] = [...activity.at(second)]
    .map((number) => staging.statements[number]!)
    .filter(({ statement }) => statement.type === "goal" || statement.type === "keys")
    .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0));
  // One target asks for many coordinates of the same key. Interpolate only
  // after stronger wishes have left a coordinate open, once for this second.
  const readings: Map<IAutoMovieResolvedStatement, ReturnType<typeof keyedAt>> = new Map();
  function read(wish: IAutoMovieResolvedStatement): ReturnType<typeof keyedAt> {
    let wanted: ReturnType<typeof keyedAt> | undefined = readings.get(wish);
    if (wanted === undefined) {
      wanted = activity.keys(wish).read(second);
      readings.set(wish, wanted);
    }
    return wanted;
  }
  return { ordered, value: (body, coordinate) => wishedValue(ordered, read, body, coordinate) };
}
