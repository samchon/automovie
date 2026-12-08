import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import { admitHumanConicLeast } from "../admitHumanConicLeast";

/**
 * Inserts feature runs after their assigned base anchors.
 *
 * List existing median indices in `freed` to preserve their positions and
 * tangents as features. An inserted neighbor otherwise changes a median's
 * control triangle. Use `convert` to preserve the stored curve exactly.
 */
export function humanConicSectionFeatured(
  base: IAutoMovieHumanConicSection.ILayout,
  runs: readonly IAutoMovieHumanConicSection.IFeatureRun[],
  freed: readonly number[] = [],
): IAutoMovieHumanConicSection.ILayout {
  // A least per arc names the base's arcs, which the inserted features split; it has no reading on the featured layout.
  const least: IAutoMovieHumanConicSection.ILeast | undefined =
    admitHumanConicLeast(base.least);
  if (least?.type === "perArc")
    throw new Error(
      "featured: a least per arc does not carry over to inserted features",
    );
  for (const k of freed)
    if (base.anchors[k]?.kind !== "m")
      throw new Error(`featured: anchor ${k} of the base is not a median`);
  return {
    mirror: base.mirror,
    ...(least === undefined ? {} : { least }),
    anchors: base.anchors.flatMap(
      (
        anchor: IAutoMovieHumanConicSection.IAnchor,
        k: number,
      ): IAutoMovieHumanConicSection.IAnchor[] => [
        freed.includes(k) ? { kind: "f", feature: "convex" } : anchor,
        ...runs
          .filter(
            (r: IAutoMovieHumanConicSection.IFeatureRun): boolean =>
              r.after === k,
          )
          .flatMap(
            (
              r: IAutoMovieHumanConicSection.IFeatureRun,
            ): IAutoMovieHumanConicSection.IAnchor[] => r.anchors,
          ),
      ],
    ),
  };
}
