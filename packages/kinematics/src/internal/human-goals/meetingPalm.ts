import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";
import { handSite } from "./handSite";

/** Keep the more vertical palm tangent when opposing normals, then split
 * the thumb root angle between clasping hands without changing the normal.
 */
export function meetingPalm(
  rotation: IAutoMovieQuaternion,
  oppose: boolean,
  side: AutoMovieHumanSide,
  clasp?: IRig,
): IAutoMovieQuaternion {
  if (oppose) {
    const z = Q.rotateVector(rotation, { x: 0, y: 0, z: 1 });
    const x = Q.rotateVector(rotation, { x: 1, y: 0, z: 0 });
    rotation = Q.multiply(rotation, Math.abs(z.y) > Math.abs(x.y)
      ? { x: 0, y: 0, z: 1, w: 0 }
      : { x: 1, y: 0, z: 0, w: 0 });
  }
  if (!clasp) return rotation;
  const site = clasp.sites.get(handSite(side));
  const base = clasp.skeleton?.bones.find(
    (bone) => bone.bone === `${side}ThumbMetacarpal`,
  );
  if (!site || base?.parent !== site.bone) return rotation;
  const { x, z } = Rigid.prepareRelative(site.frame)({
    position: base.rest.translation,
    rotation: site.frame.rotation,
  }).position;
  return x === 0
    ? rotation
    : Q.multiply(
        rotation,
        Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
          Math.atan(z / x) / (2 * Q.DEG2RAD),
        ),
      );
}
