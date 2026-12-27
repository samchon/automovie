import type { IAutoMovieResolvedReads } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";

/**
 * The bodies on whose movement the values of some statements can hang.
 *
 * They are the bodies that the statements read, and from there on those that any other statement
 * joins to a body which moves, because a root can be carried by any of them. A body that no
 * statement changes joins nothing, so all that stand on one ground do not hang on each other.
 */
export function findFollowed(
  { staging, reads }: Pick<ITimed, "staging" | "reads">,
  numbers: readonly number[],
): ReadonlySet<number> {
  if (numbers.length === 0) return new Set();
  const alone: readonly (readonly number[])[] = reads.statements.map(bodiesOf);
  const joined: readonly (readonly number[])[] = reads.statements.map(
    ({ statements }, statement) => [
      ...alone[statement]!,
      ...Array.from(statements).flatMap((named) => alone[named]!),
    ],
  );
  const found: Set<number> = new Set(
    numbers.flatMap((number) => joined[number]!),
  );
  const moving: ReadonlySet<number> = new Set(
    reads.statements.flatMap(({ changes }) => [...changes]),
  );
  const readers: readonly number[][] = staging.bodies.map(() => []);
  joined.forEach((bodies, statement) => {
    for (const body of bodies)
      if (moving.has(body)) readers[body]!.push(statement);
  });
  // A set gives what is added while it is read, so each body is read once.
  for (const body of found)
    for (const statement of readers[body]!)
      for (const other of joined[statement]!) found.add(other);
  return found;
}

/** Every body that a statement reads or moves. */
function bodiesOf(
  { unknowns, ends, changes, loose, masses, carried }: IAutoMovieResolvedReads.IStatement,
): readonly number[] {
  return [
    ...new Set([
      ...unknowns.map(({ body }) => body), ...ends.map(({ body }) => body),
      ...changes, ...loose, ...masses, ...carried,
    ]),
  ];
}
