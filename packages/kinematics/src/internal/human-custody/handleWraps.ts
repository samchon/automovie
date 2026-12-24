import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { transverseWrap } from "./transverseWrap";

/**
 * Palm-inward attachment frames for a non-symmetric handle whose outward
 * normal (+Y) opposes the palm. Keeps contact position exact and palm normal
 * strictly opposed (-Y_handle); includes the 4 cardinal orientations plus one
 * closed-form forearm-aligned in-plane tangent yaw when an elbow is supplied.
 */
export function handleWraps(
  side: AutoMovieHumanSide,
  handle: Frame,
  options?: {
    readonly includeRaw?: boolean;
    readonly world?: Frame;
    readonly elbow?: Frame["position"];
  },
): Frame[] {
  const primary = side === "left"
    ? { x: 0, y: 0, z: 1, w: 0 }
    : { x: 1, y: 0, z: 0, w: 0 };
  const alternate = side === "left"
    ? { x: 1, y: 0, z: 0, w: 0 }
    : { x: 0, y: 0, z: 1, w: 0 };
  const wraps: Frame["rotation"][] = [
    primary,
    transverseWrap(1),
    transverseWrap(-1),
    alternate,
  ];
  if (options?.world && options.elbow) {
    const localRay = Q.rotateVector(
      Q.inverse(options.world.rotation),
      V.subtract(options.world.position, options.elbow),
    );
    const planar = { x: localRay.x, y: 0, z: localRay.z };
    if (V.length(planar) > 1e-6) {
      const distal = V.normalize(planar);
      const axis = { x: side === "right" ? 1 : -1, y: 0, z: 0 };
      const opposed = { x: 0, y: -1, z: 0 };
      wraps.push(
        Rotation.aimPlane({ x: 0, y: 1, z: 0 }, axis, opposed, distal, 0),
      );
      // Closed-form midpoint between the forearm ray and the handle's along (+X)
      // axis splits wrist deviation evenly across lifts or slides on flat walls.
      const along = { x: distal.x >= 0 ? 1 : -1, y: 0, z: 0 };
      const mid = V.add(distal, along);
      if (V.length(mid) > 1e-6)
        wraps.push(Rotation.aimPlane({ x: 0, y: 1, z: 0 }, axis, opposed, V.normalize(mid), 0));
    }
  }
  const out = wraps.map(
    (wrap): Frame => ({
      position: handle.position,
      rotation: Q.multiply(handle.rotation, wrap),
    }),
  );
  if (options?.includeRaw) out.push(handle);
  return out;
}
