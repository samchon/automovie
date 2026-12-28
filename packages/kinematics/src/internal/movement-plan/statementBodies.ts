import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

/** All participants, including fixed ends, a named set and the loads that a frame reads. */
export function statementBodies(
  { bodies: own, sets }: IAutoMovieResolvedStatement,
  { unknowns, may, ends, changes, loose, masses, carried }: IAutoMovieResolvedReads.IStatement,
): Set<number> {
  const bodies: Set<number> = new Set(own);
  for (let i: number = 0; i < sets.length; ++i) {
    const { parts } = sets[i]!;
    for (let j: number = 0; j < parts.length; ++j) bodies.add(parts[j]!.body);
  }
  for (let i: number = 0; i < unknowns.length; ++i)
    bodies.add(unknowns[i]!.body);
  for (let i: number = 0; i < may.length; ++i)
    bodies.add(may[i]!.body);
  for (let i: number = 0; i < ends.length; ++i)
    bodies.add(ends[i]!.body);
  for (let i: number = 0; i < changes.length; ++i)
    bodies.add(changes[i]!);
  for (let i: number = 0; i < loose.length; ++i)
    bodies.add(loose[i]!);
  for (let i: number = 0; i < masses.length; ++i)
    bodies.add(masses[i]!);
  for (let i: number = 0; i < carried.length; ++i)
    bodies.add(carried[i]!);
  return bodies;
}
