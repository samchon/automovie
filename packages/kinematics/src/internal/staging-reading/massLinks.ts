import type { IAutoMovieResolvedRig } from "@automovie/interface";

/** Numbers of the links of a rig that weigh something. */
export function massLinks(
  { rig, links }: IAutoMovieResolvedRig,
): readonly number[] {
  const heavy: ReadonlySet<string> = new Set<string>(
    rig.links.filter(({ mass }): boolean => mass !== null && mass.mass > 0).map(
      ({ id }): string => id,
    ),
  );
  return links.flatMap(
    ({ id }, link: number): readonly number[] => (heavy.has(id) ? [link] : []),
  );
}
