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
  activity: ReturnType<typeof prepareActivity> = prepareActivity(staging, seconds),
  active: Int32Array = activity.at(second),
): {
  readonly ordered: readonly IAutoMovieResolvedStatement[];
  value(body: number, coordinate: number): number | null;
} {
  const ordered: readonly IAutoMovieResolvedStatement[] = [...active]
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
  // Keep the original order even where a keyed row and a scalar goal
  // compete. A row with no value at this second still falls through.
  const byBody = new Map<number, Map<number, IAutoMovieResolvedStatement[]>>();
  for (const wish of ordered) {
    const { statement, coordinates } = wish;
    if (statement.type !== "keys" &&
      (statement.type !== "goal" || statement.aim.type !== "measure" ||
        statement.aim.measure.type !== "coordinate")) continue;
    for (const use of coordinates) {
      if (use.coordinates.length !== 1) continue;
      const axis = use.coordinates[0]!;
      let axes = byBody.get(use.body);
      if (!axes) {
        axes = new Map();
        byBody.set(use.body, axes);
      }
      const list = axes.get(axis);
      if (!list) axes.set(axis, [wish]);
      else if (list.at(-1) !== wish) list.push(wish);
    }
  }
  return { ordered, value: (body, coordinate) =>
    wishedValue(byBody.get(body)?.get(coordinate) ?? [], read, body, coordinate) };
}
