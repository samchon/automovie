import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import { middleOf } from "../curve-writing/middleOf";
import type { keyedAt } from "../joint-keeping/keyedAt";

/**
 * The value that the strongest wish for one coordinate alone states, or `null`.
 *
 * @param wishes From the strongest on.
 */
export function wishedValue(
  wishes: readonly IAutoMovieResolvedStatement[],
  read: (wish: IAutoMovieResolvedStatement) => ReturnType<typeof keyedAt>,
  body: number,
  coordinate: number,
): number | null {
  for (const wish of wishes) {
    const { statement, coordinates, bodies } = wish;
    if (statement.type === "keys" && bodies[0] === body) {
      const value: number | null = read(wish).get(coordinate)?.value ?? null;
      if (value !== null) return value;
    }
    if (statement.type !== "goal" || statement.aim.type !== "measure") continue;
    const { measure, within } = statement.aim;
    const use = coordinates[0];
    if (measure.type !== "coordinate" || use === undefined) continue;
    // A share of several joints is one number for all of them and gives none its own.
    if (
      use.body !== body ||
      use.coordinates.length !== 1 ||
      use.coordinates[0] !== coordinate
    )
      continue;
    const middle: number | null = middleOf(within);
    if (middle !== null) return middle;
  }
  return null;
}
