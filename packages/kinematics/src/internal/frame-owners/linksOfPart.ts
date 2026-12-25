import type {
  IAutoMovieResolvedRig,
  IAutoMovieResolvedSet,
} from "@automovie/interface";

/** Numbers of the links that have a solid of a named part, each once. */
export function linksOfPart(
  { links, rig }: IAutoMovieResolvedRig,
  part: IAutoMovieResolvedSet.IPart,
): readonly number[] {
  // Single solids are counted over all links in the order in which the rig states them.
  const owners: readonly string[] = rig.links.flatMap(({ id, solids }) =>
    solids.map(() => id),
  );
  const named: ReadonlySet<string> = new Set(
    Array.from(part.solids, (solid) => owners[solid]!),
  );
  const whole: ReadonlySet<number> = new Set(part.links);
  return links.flatMap(
    ({ id }, link) => (owners.includes(id) && (whole.has(link) || named.has(id))
      ? [link]
      : []),
  );
}
