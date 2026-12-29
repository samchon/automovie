import type {
  IAutoMovieResolvedFrame,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieStagedSampleBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieKinematicsStagedSampling } from "@automovie/kinematics";

import { matterAt } from "./matterAt";

/**
 * How rough one side of a relation sounds when something slides over it: the
 * `scraping` of the matter that is touched.
 *
 * @returns Undefined when no body carries the side, or its material does not say.
 */
export function scrapingAt(
  motion: Pick<IAutoMovieStagedMotion, "bodies">,
  sample: Pick<IAutoMovieStagedSample, "bodies">,
  side: IAutoMovieResolvedFrame,
  point: IAutoMovieVector3,
  search?: AutoMovieKinematicsStagedSampling.SolidSearch,
): number | undefined {
  if (side.type === "derived" || side.body === -1) return undefined;
  const { rig } = motion.bodies[side.body]!;
  const state: IAutoMovieStagedSampleBody = sample.bodies[side.body]!;
  return state.type === "absent" || !rig.rig.materials?.some((
    { scraping },
  ): boolean => scraping !== undefined)
    ? undefined
    : matterAt(rig, state, side.site, point, search)?.scraping;
}
