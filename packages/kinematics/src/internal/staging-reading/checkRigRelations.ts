import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieRigSolid } from "@automovie/interface";

/** Test what the parts of a rig are to keep to each other in every pose. */
export function checkRigRelations(
  { rig, names }: AutoMovieGeometryRigReadingOperations.IRigLayout,
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
): void {
  rig.relations?.forEach((relation, index: number): void => {
    const segments: AutoMovieGeometryRigReadingOperations.ReadingPath = ["relations", index];
    AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "tolerance"], relation.tolerance, { above: 0, unit: "m" });
    if (relation.type === "covered") {
      for (const side of ["of", "on"] as const) {
        const site: AutoMovieGeometryRigReadingOperations.IRigPart<"link" | "site" | "loose"> | undefined = names.frames.get(relation[side]);
        if (
          site?.kind !== "site" || rig.sites![site.index]!.surface.type === "point"
        )
          AutoMovieGeometryRigReadingOperations.refuseName(report, [...segments, side], relation[side], "a site with a surface",
            rig.sites?.flatMap(({ id, surface }): readonly string[] => (surface.type === "point" ? [] : [id])) ?? []);
      }
      return;
    }
    if (relation.type === "apart") {
      const first: ReadonlySet<IAutoMovieRigSolid> = new Set(relation.a.flatMap((
        name,
        at,
      ) => find(name, [...segments, "a", at])));
      const secondByEntry: readonly (readonly IAutoMovieRigSolid[])[] = relation.b.map((
        name: string,
        at: number,
      ) => find(name, [...segments, "b", at]));
      const second: ReadonlySet<IAutoMovieRigSolid> = new Set(secondByEntry.flat());
      // Allow a single repeated use to compare every pair of its distinct copies when both
      // sides resolve to the exact same multi-solid set (>= 2 distinct solids).
      const isMultiSelfGroup: boolean =
        first.size >= 2 &&
        first.size === second.size &&
        [...first].every((solid) => second.has(solid));
      if (!isMultiSelfGroup) {
        relation.b.forEach((name: string, at: number): void => {
          const shared: IAutoMovieRigSolid | undefined = secondByEntry[at]!.find((
            solid,
          ): boolean => first.has(solid));
          if (shared)
            AutoMovieGeometryRigReadingOperations.addFinding(report, {
              kind: "duplicate",
              segments: [...segments, "b", at],
              value: name,
              expected: "Solids that the other group does not hold",
              reason: `"${shared.id}" stands in both groups and is never apart from itself.`,
              fix: "Take it out of one group.",
            });
        });
      }
      return;
    }
    relation.group.forEach((name: string, at: number): void => void find(name, [...segments, "group", at]));
    relation.volume.forEach((name: string, at: number): void => {
      const solids: readonly IAutoMovieRigSolid[] = find(name, [...segments, "volume", at]);
      const open: IAutoMovieRigSolid | undefined = solids.find((
        solid,
      ): boolean => solid.kind === "terrain" || (solid.kind === "mesh" && solid.closed === false));
      if (open)
        AutoMovieGeometryRigReadingOperations.addFinding(report, {
          kind: "unsupported",
          segments: [...segments, "volume", at],
          value: name,
          expected: "Closed solids",
          reason: `"${open.id}" is a surface without an inside.`,
          fix: "Name a closed solid.",
        });
    });
  });

  function find(
    name: string,
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  ): readonly IAutoMovieRigSolid[] {
    const solid: AutoMovieGeometryRigReadingOperations.IRigSolidPlace | undefined = names.solids.get(name);
    if (solid) return [rig.links[solid.link]!.solids[solid.index]!];
    const link: AutoMovieGeometryRigReadingOperations.IRigPart<"link" | "site" | "loose"> | undefined = names.frames.get(
      name,
    );
    if (link?.kind === "link") return rig.links[link.index]!.solids;
    AutoMovieGeometryRigReadingOperations.refuseName(report, segments, name, "a link or a solid", [
      ...rig.links.map(({ id }): string => id),
      ...names.solids.keys(),
    ]);
    return [];
  }
}
