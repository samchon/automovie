import type { IAutoMovieStagingOpponent } from "@automovie/interface";

import type { AutoMovieKinematicsRankedProgram } from "../../services/AutoMovieKinematicsRankedProgram";
import { addressKey } from "../staging-reading/addressKey";
import { limitKey } from "./limitKey";

/**
 * Name what holds back the last rank of a program, the strongest rank first and then by its
 * pull.
 *
 * Rows of different units are compared by how hard they pull at the unknowns, counted against
 * the cost of these.
 *
 * @param stronger The rows of all ranks before the last one, in their order.
 */
export function readOpponents(
  stronger: readonly (readonly IOpposedRow[])[],
  { active, pressures }: AutoMovieKinematicsRankedProgram.IStep,
  weights: Float64Array,
): readonly IAutoMovieStagingOpponent[] {
  const pulls = stronger.flatMap((rows: readonly IOpposedRow[], rank: number) => Array.from(active[rank]!, (
    index: number,
    place: number,
  ) => {
    const pressure: number = pressures[rank]![place]!;
    const { change, behind } = rows[index]!;
    const length: number = Math.sqrt(change.reduce((
      sum: number,
      share: number,
      unknown: number,
    ): number => sum + (share * share) / weights[unknown]!, 0));
    // A row that holds at its greatest value has a pressure below 0.
    return { rank, pull: Math.abs(pressure) * length, by: behind[pressure < 0 ? 1 : 0] };
  }));
  const greatest: number = pulls.reduce(
    (most: number, { pull }): number => Math.max(most, pull),
    0,
  );
  const found: Map<string, IAutoMovieStagingOpponent> = new Map();
  for (
    const { pull, by } of
    pulls.sort((a, b): number => a.rank - b.rank || b.pull - a.pull)
  ) {
    if (by === null || pull <= PULLS * greatest) continue;
    const name: string = by.type === "limit"
      ? limitKey(by)
      : addressKey(by.statement);
    if (!found.has(`${by.type}/${name}`)) found.set(`${by.type}/${name}`, by);
  }
  return [...found.values()];
}

/** Part of the greatest pull below which a row does not stand against a wish. */
const PULLS: number = 1e-6;

/** One row of a program with what stands behind its two bounds. */
interface IOpposedRow {
  /** Its change with each unknown. */
  readonly change: Float64Array;

  /** Behind its least and its greatest value, or `null` where nothing has a name. */
  readonly behind: readonly [least: IAutoMovieStagingOpponent | null, most: IAutoMovieStagingOpponent | null];
}
