import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

/** All participants, including fixed ends, a named set and the loads that a frame reads. */
export function statementBodies(
  one: IAutoMovieResolvedStatement,
  read: IAutoMovieResolvedReads.IStatement,
): Set<number> {
  const bodies = new Set(one.bodies);
  for (const set of one.sets)
    for (const part of set.parts) bodies.add(part.body);
  for (const list of [read.unknowns, read.may, read.ends])
    for (const { body } of list) bodies.add(body);
  for (const list of [read.changes, read.loose, read.masses, read.carried])
    for (const body of list) bodies.add(body);
  return bodies;
}
