import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieMotionHumanEffectorHeld as Held,
  IAutoMovieCompilerFinding,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";

export function propMaterial(
  { prop, site, axis, along }: Held,
  sites: ReadonlyMap<string, Frame> | undefined,
  path: readonly string[],
): IAutoMovieResult<Frame | undefined, IAutoMovieCompilerFinding, null> {
  if (along !== undefined) {
    if (axis && along >= 0 && along <= 1) {
      // Admitted along share on declared axis.
    } else return motionFailure("motion.reach", "range", along, "a share from zero to one on a declared axis",
      "The held point cannot be located along this prop.", [...path, "along"]);
  }
  const point: Frame | undefined = along === undefined && site !== undefined
    ? sites?.get(site)
    : undefined;
  if (along === undefined && site !== undefined && !point)
    return motionFailure("motion.reach", "reference", site, "a measured site on " + prop,
      "The held contact site is unavailable.", [...path, "site"]);
  if (!axis) return { success: true, value: point };

  const from: Vector | undefined = sites?.get(axis.from)?.position;
  const to: Vector | undefined = sites?.get(axis.to)?.position;
  if (!from || !to) return motionFailure("motion.reach", "reference", !from ? axis.from : axis.to,
    "two measured sites on " + prop, "The held axis lacks an endpoint.", [...path, "axis", !from ? "from" : "to"]);
  const line: Vector = V.subtract(to, from);
  const extent: number = Math.max(
    Math.abs(line.x),
    Math.abs(line.y),
    Math.abs(line.z),
  );
  // Detect overflow in endpoint difference.
  if (extent > 0 && extent < Infinity) {
    // Valid nonzero axis.
  } else return motionFailure("motion.reach", "range", prop, "a nonzero representable axis",
    "The endpoint separation does not define a direction.", [...path, "axis"]);
  // three.js 7817146 src/math/Vector3.js:840-848 and test/unit/src/math/Vector3.tests.js:801-817.
  // Use the endpoint itself at one to avoid cancellation in from + (to - from).
  const position: Vector = along === undefined
    ? (point?.position ?? { x: 0, y: 0, z: 0 })
    : along === 0
      ? from
      : along === 1
        ? to
        : V.addScaled(from, line, along);
  const forward: Vector = { x: 0, y: 0, z: 1 };
  let rotation: IAutoMovieQuaternion;
  if (axis.edge === undefined)
    rotation = Rotation.shortestArcBetween(forward, line);
  else {
    const edge: Frame | undefined = sites?.get(axis.edge);
    if (!edge) return motionFailure("motion.reach", "reference", axis.edge, "an oriented edge on " + prop,
      "The edge has no measured normal.", [...path, "axis", "edge"]);
    const up: Vector = { x: 0, y: 1, z: 0 };
    const direction: Vector = V.normalize(line);
    const normal: Vector = Q.rotateVector(edge.rotation, up);
    // The requested +Y and +Z must be orthogonal. Use Drake a09e1934
    // math/rotation_matrix.h:743-760,965-968 and math/test/rotation_matrix_test.cc:159-177.
    if (Math.abs(V.dot(direction, normal)) <= 128 * Number.EPSILON) {
      // Edge normal is perpendicular to axis.
    } else return motionFailure("motion.reach", "range", axis.edge, "an edge normal perpendicular to the axis",
      "No rigid orientation matches both directions.", [...path, "axis", "edge"]);
    // ozz-animation 744eb9d9 src/animation/runtime/ik_aim_job.cc:123-183
    // and test/animation/runtime/ik_aim_job_tests.cc:157-305.
    rotation = Rotation.aimPlane(forward, up, direction, normal, 0);
  }
  return { success: true, value: { position, rotation } };
}
