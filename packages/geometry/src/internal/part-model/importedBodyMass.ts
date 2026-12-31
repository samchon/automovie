import type {
  IAutoMovieLinkBodyDynamic,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { primitiveMatter } from "../model-form/primitiveMatter";
import { preparePhysicalInertiaTensor } from "../physical-inertia/preparePhysicalInertiaTensor";
import { capsuleMass } from "../physical-mass-properties/capsuleMass";
import { hullFacesMass } from "../physical-mass-properties/hullFacesMass";
import { physicalPrincipalAxes } from "../physical-mass-properties/physicalPrincipalAxes";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { identity } from "../rigid-transforms/transform/identity";
import { multiply } from "../rotation/quaternion/multiply";
import { add, scale } from "../vectors/vector3";

/** Read a supplied body's moments in its carrier. Only unstated data needs a solid integral. */
export function importedBodyMass(body: IAutoMovieLinkBodyDynamic) {
  const { mass, centerOfMass } = body.body;
  const { inertia, principal } = body;
  if (inertia && centerOfMass)
    return { localCom: centerOfMass, inertia, localInertiaRotation: principal ?? identity().rotation };
  const solids = body.shapes.map(measure);
  const first = solids[0];
  if (!first) throw new RangeError("A missing centre or inertia requires solid colliders.");
  let volume = first.volume;
  let moment: IAutoMovieVector3 | undefined;
  for (let i = 1; i < solids.length; i++) {
    const solid = solids[i]!;
    moment = add(moment ?? scale(first.centerOfMass, first.volume), scale(solid.centerOfMass, solid.volume));
    volume += solid.volume;
  }
  if (volume === Infinity) throw new RangeError("Combined collider volume overflowed.");
  const localCom = centerOfMass ?? (moment ? scale(moment, 1 / volume) : first.centerOfMass);
  if (inertia) return { localCom, inertia, localInertiaRotation: principal ?? identity().rotation };
  if (solids.length === 1 && !centerOfMass)
    return { localCom, inertia: scale(first.unit, mass), localInertiaRotation: first.inertiaRotation };
  const parts = solids.map((solid) => {
    const kg = mass * (solid.volume / volume);
    return {
      mass: kg, centerOfMass: solid.centerOfMass,
      inertia: scale(solid.unit, kg), inertiaRotation: solid.inertiaRotation,
    };
  });
  const axes = physicalPrincipalAxes(preparePhysicalInertiaTensor(parts)(parts, localCom));
  return { localCom, inertia: axes.moments, localInertiaRotation: axes.rotation };
}

function measure(shape: IAutoMoviePhysicalShape) {
  const { transform } = shape;
  if (shape.kind === "hull") {
    const hull = hullFacesMass(shape.hull ?? buildPhysicalHullFaces(shape.points));
    return {
      volume: hull.volume, centerOfMass: preparePoint(transform)(hull.centerOfMass),
      unit: hull.inertia, inertiaRotation: multiply(transform.rotation, hull.inertiaRotation),
    };
  }
  if (shape.kind === "box") {
    const { x, y, z } = shape.halfExtents;
    const { volume, unit } = primitiveMatter({ type: "box", width: 2 * x, height: 2 * y, depth: 2 * z });
    return { volume, unit, centerOfMass: transform.position, inertiaRotation: transform.rotation };
  }
  const { volume, inertia } = capsuleMass(shape.radius, shape.kind === "sphere" ? 0 : shape.halfLength);
  return { volume, unit: inertia, centerOfMass: transform.position, inertiaRotation: transform.rotation };
}
