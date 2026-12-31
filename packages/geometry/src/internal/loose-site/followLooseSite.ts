import type {
  IAutoMovieQuaternion,
  IAutoMovieRigSiteOnLoose,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import type { ILooseBlock } from "./ILooseBlock";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseSite } from "./ILooseSite";
import { followLooseSites } from "./followLooseSites";

/**
 * Follow a site through all that is cut, torn or joined in the loose part that carries it.
 *
 * @param matter The part as its rig states it.
 * @param carried The points of the rig that carry the site.
 * @param blocks The changes in the order of time. One that states neither where its points
 *   come from nor cells changes nothing.
 * @param rotation Attitude of the site at rest, in the axes of the part.
 * @returns What is read of each block, `null` from the block on in which nothing at the site
 *   was left.
 */
export function followLooseSite(
  matter: ILooseMatter,
  carried: readonly IAutoMovieRigSiteOnLoose.IPoint[],
  blocks: readonly ILooseBlock[],
  rotation: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.identity(),
): readonly (ILooseSite | null)[] {
  return followLooseSites(matter, [{ points: carried, rotation }], blocks)[0]!;
}
