import type { IAutoMovieResolvedRig } from "@automovie/interface";

/** Numbers of the links of a rig that have a solid. */
export function solidLinks(
  { rig, links }: IAutoMovieResolvedRig,
): readonly number[] {
  const solid: ReadonlySet<string> = new Set<string>(
    rig.links.filter(({ solids }): boolean => solids.length > 0).map(
      ({ id }): string => id,
    ),
  );
  return links.flatMap(
    ({ id }, link: number): readonly number[] => (solid.has(id) ? [link] : []),
  );
}
