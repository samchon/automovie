import type {
  IAutoMovieModelPlace,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { inverse, prepareCompose } from "../rigid-transforms/rigidTransform";
import { rotateVector } from "../rotation/quaternion";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentPatch } from "./environmentPatch";
import { isUprightFrame } from "./isUprightFrame";
import { supportArea } from "./supportArea";

/**
 * Lay a ground of a placed model in the world. A site is taken where the joints of the
 * model have brought it, and a surface where the model stands.
 *
 * @param frame Where the model stands.
 * @param sites The sites of the model at the state of its joints.
 * @param layerFrame Non-upright layer frame whose `+Y` is up for this layer, when applicable.
 * @returns `null` for a site that stands upright or leans over, which bears nobody.
 */
export function layGround(
  { entryId, spaceId, surface, site, walkable, depth }: IEnvironmentState.IGround,
  frame: IAutoMovieRigidTransform, sites: readonly IAutoMovieModelPlace[],
  layerFrame?: IAutoMovieRigidTransform,
): IEnvironmentState.IPatch | null {
  const turned: IAutoMovieRigidTransform | undefined = layerFrame && !isUprightFrame(layerFrame)
    ? layerFrame
    : undefined;
  let laid: IAutoMovieRigidTransform = frame;
  if (site !== undefined) {
    const found: IAutoMovieModelPlace | undefined = sites.find(
      ({ id }) => id === site,
    );
    const area = found ? supportArea(found) : null;
    if (area === null) return null;
    laid = prepareCompose(frame)(area.frame);
    const checkFrame: IAutoMovieRigidTransform = turned
      ? prepareCompose(inverse(turned))(laid)
      : laid;
    // The rounding of the turns alone can leave the normal of an upright site a little rise.
    if (rotateVector(checkFrame.rotation, { x: 0, y: 1, z: 0 }).y <= weldDistance(1))
      return null;
  }
  return {
    ...environmentPatch(entryId, spaceId, surface, laid, walkable, false, undefined, turned),
    ...(depth === undefined ? {} : { depth }),
  };
}
