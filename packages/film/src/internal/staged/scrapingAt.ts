import type {
  IAutoMovieResolvedFrame,
  IAutoMovieRigLoose,
  IAutoMovieRigMaterial,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieStagedSampleBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { nearestSolid } from "./nearestSolid";

/**
 * How rough one side of a relation sounds when something slides over it: the
 * `scraping` of the solid nearest to the point, or of the loose part.
 *
 * @returns Undefined when no body carries the side, or its material does not say.
 */
export function scrapingAt(
  motion: Pick<IAutoMovieStagedMotion, "bodies">,
  sample: Pick<IAutoMovieStagedSample, "bodies">,
  side: IAutoMovieResolvedFrame,
  point: IAutoMovieVector3,
): number | undefined {
  if (side.type === "derived" || side.body === -1) return undefined;
  const { rig } = motion.bodies[side.body]!;
  const state: IAutoMovieStagedSampleBody = sample.bodies[side.body]!;
  const materials: readonly IAutoMovieRigMaterial[] = rig.rig.materials ?? [];
  if (state.type === "absent" || !materials.some(({ scraping }): boolean => scraping !== undefined)) return undefined;
  const loose: IAutoMovieRigLoose | undefined = side.type === "loose"
    ? rig.rig.loose?.[rig.sites[side.site]!.loose]
    : undefined;
  const material: string | undefined = loose
    ? "material" in loose ? loose.material : undefined
    : nearestSolid(rig)(state, point)?.material;
  return materials.find(({ id }): boolean => id === material)?.scraping;
}
