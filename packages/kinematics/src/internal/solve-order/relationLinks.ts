import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigRelation,
} from "@automovie/interface";

/** Numbers of the links whose parts a relation of the rig compares. */
export function relationLinks(
  { rig, links, sites }: IAutoMovieResolvedRig,
  relation: IAutoMovieRigRelation,
): readonly number[] {
  if (relation.type === "covered")
    return sites.filter(({ id, link }): boolean => link >= 0 && (id === relation.of || id === relation.on)).map((
      { link },
    ): number => link);
  const names: ReadonlySet<string> = new Set<string>(
    relation.type === "apart"
      ? [...relation.a, ...relation.b]
      : [...relation.group, ...relation.volume],
  );
  const owners: ReadonlySet<string> = new Set<string>(
    rig.links.filter(({ id, solids }): boolean => names.has(id) || solids.some((
      solid,
    ): boolean => names.has(solid.id))).map(
      ({ id }): string => id,
    ),
  );
  return links.flatMap(
    ({ id }, link: number): readonly number[] => (owners.has(id) ? [link] : []),
  );
}
