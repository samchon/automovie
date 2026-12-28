import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

/** All participants, including fixed ends, a named set and the loads that a frame reads. */
export function statementBodies(
  one: IAutoMovieResolvedStatement,
  read: IAutoMovieResolvedReads.IStatement,
): Set<number> {
  const bodies: Set<number> = new Set(one.bodies);
  for (let i: number = 0; i < one.sets.length; ++i) {
    const { parts } = one.sets[i]!;
    for (let j: number = 0; j < parts.length; ++j) bodies.add(parts[j]!.body);
  }
  for (let i: number = 0; i < read.unknowns.length; ++i)
    bodies.add(read.unknowns[i]!.body);
  for (let i: number = 0; i < read.may.length; ++i)
    bodies.add(read.may[i]!.body);
  for (let i: number = 0; i < read.ends.length; ++i)
    bodies.add(read.ends[i]!.body);
  for (let i: number = 0; i < read.changes.length; ++i)
    bodies.add(read.changes[i]!);
  for (let i: number = 0; i < read.loose.length; ++i)
    bodies.add(read.loose[i]!);
  for (let i: number = 0; i < read.masses.length; ++i)
    bodies.add(read.masses[i]!);
  for (let i: number = 0; i < read.carried.length; ++i)
    bodies.add(read.carried[i]!);
  return bodies;
}
