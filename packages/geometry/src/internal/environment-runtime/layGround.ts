import type { IAutoMovieAffordance, IAutoMovieRigidTransform } from "@automovie/interface";

import { prepareCompose } from "../rigid-transforms/rigidTransform";
import { rotateVector } from "../rotation/quaternion";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentPatch } from "./environmentPatch";
import { supportArea } from "./supportArea";

/**
 * Lay a ground of a placed model in the world. A site is taken where the joints of the
 * model have brought it, and a surface where the model stands.
 *
 * @param frame Where the model stands.
 * @param sites The sites of the model at the state of its joints.
 * @returns `null` for a site that stands upright or leans over, which bears nobody.
 */
export function layGround(
  { entryId, spaceId, surface, site, walkable, depth }: IEnvironmentState.IGround,
  frame: IAutoMovieRigidTransform, sites: readonly IAutoMovieAffordance[],
): IEnvironmentState.IPatch | null {
  let laid: IAutoMovieRigidTransform = frame;
  if (site !== undefined) {
    const found: IAutoMovieAffordance | undefined = sites.find(({ id }) => id === site);
    const area = found ? supportArea(found) : null;
    if (area === null) return null;
    laid = prepareCompose(frame)(area.frame);
    if (rotateVector(laid.rotation, { x: 0, y: 1, z: 0 }).y <= UPRIGHT) return null;
  }
  return { ...environmentPatch(entryId, spaceId, surface, laid, walkable), ...(depth === undefined ? {} : { depth }) };
}

/** Rise of the normal of a site, as a share of its length, that the rounding of its turns alone can leave. */
const UPRIGHT: number = 1e-12;
