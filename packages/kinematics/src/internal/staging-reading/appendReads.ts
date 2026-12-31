import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { findReads } from "./findReads";
import { prepareSolidOwners } from "./prepareSolidOwners";
import { prepareWays } from "./prepareWays";
import { prepareWishes } from "./prepareWishes";
import { readStatementUnknowns } from "./readStatementUnknowns";

/**
 * List what a staging reads whose first statements were read before.
 *
 * An appended wish can change the direction of an earlier coupling. In that case, rebuild both
 * directions of the index. Other statements read only earlier declarations.
 *
 * @param staging The staging with the statements at its end that are new.
 * @param known The reads of all statements before them, over the same bodies.
 */
export function appendReads(
  staging: IAutoMovieResolvedStaging,
  known: IAutoMovieResolvedReads,
): IAutoMovieResolvedReads {
  const { roots, ties } = known;
  const extra = staging.statements.slice(known.statements.length);
  if (extra.length === 0) return known;
  if (extra.some(({ statement: { type } }) => type === "keys" || type === "path" || type === "goal") &&
    staging.statements.some(({ statement }, index) => index < known.statements.length && statement.type === "coupling"))
    return findReads(staging);
  const wished = prepareWishes(staging);
  const ownersOf = prepareSolidOwners();
  const ways: ReturnType<typeof prepareWays> = prepareWays(staging, roots, []);
  const first: number = known.statements.length;
  const added: readonly IAutoMovieResolvedReads.IStatement[] = extra.map(
    (_, index) =>
      readStatementUnknowns(staging, roots, ways, first + index, wished, ownersOf),
  );
  // Invert just the new incidences. A root uses slot zero, its coordinates follow.
  const changed = new Map<number, Map<number, number[]>>();
  for (const [index, { unknowns }] of added.entries())
    for (const { body, root, coordinates } of unknowns) {
      let slots = changed.get(body);
      if (slots === undefined) changed.set(body, slots = new Map());
      const add = (slot: number): void => {
      const row = slots.get(slot);
      if (row === undefined) slots.set(slot, [first + index]);
      else if (row.at(-1) !== first + index) row.push(first + index);
    };
      if (root) add(0);
      for (const coordinate of coordinates) add(1 + coordinate);
    }
  const bodies = known.bodies.slice();
  for (const [body, slots] of changed) {
    const own = bodies[body]!;
    const coordinates = own.coordinates.slice();
    for (const [slot, more] of slots)
      if (slot !== 0)
        coordinates[slot -
        1] = join(coordinates[slot - 1]!, more);
    bodies[body] = { root: join(own.root, slots.get(0) ?? []), coordinates };
  }
  return { roots, ties, statements: [...known.statements, ...added], bodies };
}

function join(readers: Int32Array, more: readonly number[]): Int32Array {
  if (more.length === 0) return readers;
  const all = new Int32Array(readers.length + more.length);
  all.set(readers);
  all.set(more, readers.length);
  return all;
}
