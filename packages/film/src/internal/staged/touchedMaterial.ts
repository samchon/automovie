import type {
  AutoMovieAcousticMaterial,
  IAutoMovieResolvedRig,
  IAutoMovieRigSolid,
  IAutoMovieStagedSamplePresent,
  IAutoMovieVector3,
} from "@automovie/interface";

import { nearestSolid } from "./nearestSolid";

/**
 * What a body sounds as where it is touched: the material of its solid that lies
 * nearest to the point. Null when it has no solid or that material does not say.
 */
export function touchedMaterial(
  rig: Pick<IAutoMovieResolvedRig, "rig" | "links">,
  sample: Pick<IAutoMovieStagedSamplePresent, "frames">,
  point: IAutoMovieVector3,
): AutoMovieAcousticMaterial | null {
  const solid: IAutoMovieRigSolid | null = nearestSolid(rig)(sample, point);
  return rig.rig.materials?.find(({ id }): boolean => id === solid?.material)?.acoustic ??
    null;
}
