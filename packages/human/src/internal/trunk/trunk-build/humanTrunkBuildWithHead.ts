import type {
  IAutoMovieHumanTrunkBuild,
  IAutoMovieHumanTrunkViews,
  IAutoMovieLoftContract,
} from "@automovie/interface";

/**
 * Preserve the existing upper scalar support from the canonical head axis;
 * the regular shared connection excludes that support's dome from the loft
 * domain.
 */
export function humanTrunkBuildWithHead(
  trunk: IAutoMovieHumanTrunkBuild.IInput,
  head: IAutoMovieHumanTrunkBuild.IWithHeadHead,
  diagnostics: IAutoMovieLoftContract.IDiagnostic[],
): IAutoMovieHumanTrunkBuild.IInput {
  const neck: IAutoMovieHumanTrunkViews.ISite | undefined =
    trunk.views.sites.at(-1);
  if (head === undefined || neck === undefined) return trunk;
  const y: number =
    neck.y + Math.min(neck.half, (neck.front - neck.back) / 2);
  if (
    y < head.crown[1] &&
    y >= head.part.stations[0]! &&
    y < head.part.stations.at(-1)!
  )
    return { ...trunk, top: { x: head.part.axis.at(y).origin[0], y } };
  diagnostics.push({
    producer: "lane.trunk",
    level: 2,
    contract: "top closure",
    detail: `the neck dome at ${y} mm does not lie inside the head's source domain below crown ${head.crown[1]} mm`,
  });
  return trunk;
}
