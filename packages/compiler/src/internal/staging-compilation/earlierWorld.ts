import type {
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { addressKey } from "./addressKey";
import { worldName } from "./worldName";

/**
 * Find the movement of an earlier reading that a world goes on from.
 *
 * A frame may leave out a group in which a choice has taken something since, or a cycle that ended
 * after fewer passes. The world then leaves out other statements than before, and is the same one
 * all the same: what one of the two readings does not have never took part up to the second that
 * parts them. So only statements that both have are compared.
 *
 * @param world The name in the later reading.
 * @param worlds The names that were played in the earlier one.
 * @returns The earlier name, `null` when nothing was left out there, so that the declared movement
 *   is the one, or `undefined` when nobody has played it.
 */
export function earlierWorld({ world, worlds, before, after }: {
  readonly world: string;
  readonly worlds: readonly string[];
  readonly before: Reading;
  readonly after: Reading;
}): string | null | undefined {
  if (worlds.includes(world)) return world;
  if (world === worldName.BASE) return undefined;
  const wanted: string = sharedIn(world, before);
  if (wanted === "[]") return null;
  return worlds.find(
    (one) => one !== worldName.BASE && sharedIn(one, after) === wanted,
  );
}

/** The addresses that a reading of a staging knows. */
type Reading = Pick<IAutoMovieResolvedStaging, "statements">;

/** What a world leaves out, without what a reading does not know. */
function sharedIn(world: string, { statements }: Reading): string {
  const known: ReadonlySet<string> = new Set(
    statements.map(({ address }: IAutoMovieResolvedStatement) =>
      addressKey(address),
    ),
  );
  return JSON.stringify(
    (JSON.parse(world) as readonly string[]).filter((one) => known.has(one)),
  );
}
