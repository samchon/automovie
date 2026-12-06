import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalMaterial,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  readPhysicalShapeHull,
} from "../convex-hull/physical-hull/readPhysicalShapeHull";
import type { IShapeList } from "./IShapeList";
import { add } from "../vectors/vector3";
import { length } from "../vectors/vector3";
import { rotateVector } from "../rotation/quaternion";
import { scale } from "../vectors/vector3";
import { subtract } from "../vectors/vector3";

export function validatePhysicalProfile(
  profile: IAutoMoviePhysicalProfile,
): string[] {
  /*
   * Collect every range, reference, mass and tree defect before simulation. This
   * gate never repairs inputs. Mass/centre comparisons allow 1e-8 relative
   * floating-point accumulation; length is in metres. Reference searches and
   * ancestor walks can be quadratic in the declared segment/joint population.
   */
  const errors: string[] = [];
  function fail(ok: boolean, path: string): string[] {
    return ok ? [] : [path];
  }
  function rotation(q: IAutoMovieQuaternion): boolean {
    return Math.abs(Math.hypot(q.x, q.y, q.z, q.w) - 1) <= 1e-6;
  }
  function transform(t: IAutoMovieRigidTransform, path: string): string[] {
    return fail(rotation(t.rotation), `${path}.rotation`);
  }
  errors.push(...fail(profile.id.trim().length > 0, "id"));
  errors.push(...fail(profile.mass > 0, "mass"));
  errors.push(...fail(profile.provenance.trim().length > 0, "provenance"));
  errors.push(...fail(profile.segments.length > 0, "segments"));
  for (const [i, material] of profile.materials.entries()) {
    const path: string = `materials[${i}]`;
    errors.push(...fail(
      material.id.trim().length > 0 &&
        !profile.materials
          .slice(0, i)
          .some((earlier): boolean => earlier.id === material.id),
      `${path}.id`,
    ));

    errors.push(
      ...fail(material.friction >= 0 && material.friction <= 1, `${path}.friction`),
    );
    errors.push(...fail(
      material.restitution >= 0 && material.restitution <= 1,
      `${path}.restitution`,
    ));
    errors.push(...fail(material.compliance >= 0, `${path}.compliance`));
    errors.push(...fail(
      material.compliance === 0 || material.maximumCompression! > 0,
      `${path}.maximumCompression`,
    ));
    errors.push(...fail(material.damping >= 0, `${path}.damping`));
  }
  const bones: string[] = [];
  let mass: number = 0;
  let moment: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const [i, segment] of profile.segments.entries()) {
    const path: string = `segments[${i}]`;
    errors.push(...fail(
      segment.bone.trim().length > 0 && !bones.includes(segment.bone),
      `${path}.bone`,
    ));
    if (!bones.includes(segment.bone)) bones.push(segment.bone);
    errors.push(...fail(segment.mass > 0, `${path}.mass`));
    errors.push(
      ...fail(rotation(segment.inertiaRotation), `${path}.inertiaRotation`),
    );
    const inertia: IAutoMovieVector3 = segment.inertia;
    errors.push(...fail(
      inertia.x > 0 &&
        inertia.y > 0 &&
        inertia.z > 0 &&
        inertia.x <= inertia.y + inertia.z &&
        inertia.y <= inertia.x + inertia.z &&
        inertia.z <= inertia.x + inertia.y,
      `${path}.inertia`,
    ));
    errors.push(...transform(segment.neutral, `${path}.neutral`));
    errors.push(...fail(segment.shapes.length > 0, `${path}.shapes`));
    const shapes: string[] = [];
    // The simulation-only colliders are admitted as the shapes are, their
    // ids unique across both lists.
    const lists: IShapeList[] = [
      { key: "shapes", shapes: segment.shapes },
      { key: "contactShapes", shapes: segment.contactShapes ?? [] },
    ];
    for (const list of lists)
      for (const [j, shape] of list.shapes.entries()) {
        const location: string = `${path}.${list.key}[${j}]`;
        errors.push(...fail(
          shape.id.trim().length > 0 && !shapes.includes(shape.id),
          `${location}.id`,
        ));
        shapes.push(shape.id);
        errors.push(...fail(
          profile.materials.some(
            (material): boolean => material.id === shape.material,
          ),
           `${location}.material`));
        errors.push(...transform(shape.transform, `${location}.transform`));
        let hull: IAutoMoviePhysicalHullFaces.IHull | null = null;
        if (shape.kind === "box")
          errors.push(...fail(
            shape.halfExtents.x > 0 &&
              shape.halfExtents.y > 0 &&
              shape.halfExtents.z > 0,
            `${location}.halfExtents`,
          ));
        else if (shape.kind === "sphere" || shape.kind === "capsule") {
          errors.push(...fail(shape.radius > 0, `${location}.radius`));
          if (shape.kind === "capsule")
            errors.push(...fail(shape.halfLength >= 0, `${location}.halfLength`));
        } else {
          // Convex by contract: the points span a volume and none lies inside.
          hull = shape.points.length >= 4 ? readPhysicalShapeHull(shape) : null;
          errors.push(...fail(
            hull !== null &&
              hull.faces.length >= 4 &&
              hull.buried <= hull.tolerance,
            `${location}.points`,
          ));
        }
        const material: IAutoMoviePhysicalMaterial | undefined =
          profile.materials.find(
            (candidate: IAutoMoviePhysicalMaterial): boolean =>
              candidate.id === shape.material,
          );
        if (material && material.compliance > 0)
          errors.push(...fail(
            shape.kind === "box"
              ? material.maximumCompression! <
                  Math.min(
                    shape.halfExtents.x,
                    shape.halfExtents.y,
                    shape.halfExtents.z,
                  )
              : shape.kind === "hull"
                ? hull !== null && hull.depth > material.maximumCompression!
                : shape.radius > material.maximumCompression!,
            `${location}.rigidCore`,
          ));
      }
    mass += segment.mass;
    moment = add(
      moment,
      scale(
        add(
          segment.neutral.position,
          rotateVector(
            segment.neutral.rotation,
            segment.centerOfMass,
          ),
        ),
        segment.mass,
      ),
    );
  }
  errors.push(...fail(
    Math.abs(mass - profile.mass) <= 1e-8 * Math.max(1, profile.mass),
    "mass: segment sum",
  ));
  const exclusions: string[] = [];
  for (const [index, exclusion] of (
    profile.collisionExclusions ?? []
  ).entries()) {
    const key: string = JSON.stringify(
      [exclusion.a, exclusion.b].sort((a: string, b: string): number =>
        a.localeCompare(b),
      ),
    );
    errors.push(...fail(
      bones.includes(exclusion.a) &&
        bones.includes(exclusion.b) &&
        exclusion.a !== exclusion.b &&
        exclusion.reason.trim().length > 0 &&
        !exclusions.includes(key),
      `collisionExclusions[${index}]`,
    ));
    exclusions.push(key);
  }
  if (mass > 0)
    errors.push(...fail(
      length(
        subtract(
          scale(moment, 1 / mass),
          profile.centerOfMass,
        ),
      ) <= 1e-8,
      "centerOfMass: segment sum",
    ));
  for (const [i, joint] of profile.joints.entries()) {
    const path: string = `joints[${i}]`;
    const earlier: readonly IAutoMoviePhysicalJoint[] = profile.joints.slice(
      0,
      i,
    );
    errors.push(...fail(
      joint.id.trim().length > 0 &&
        !earlier.some((other): boolean => other.id === joint.id),
       `${path}.id`));
    errors.push(...fail(bones.includes(joint.parent), `${path}.parent`));
    errors.push(...fail(
      bones.includes(joint.child) &&
        joint.child !== joint.parent &&
        !earlier.some((other): boolean => other.child === joint.child),
      `${path}.child`,
    ));
    errors.push(...transform(joint.parentFrame, `${path}.parentFrame`));
    errors.push(...transform(joint.childFrame, `${path}.childFrame`));
    const parent: IAutoMoviePhysicalSegment | undefined = profile.segments.find(
      (segment: IAutoMoviePhysicalSegment): boolean =>
        segment.bone === joint.parent,
    );
    const child: IAutoMoviePhysicalSegment | undefined = profile.segments.find(
      (segment: IAutoMoviePhysicalSegment): boolean =>
        segment.bone === joint.child,
    );
    if (parent && child) {
      const first: IAutoMovieVector3 = add(
        parent.neutral.position,
        rotateVector(
          parent.neutral.rotation,
          joint.parentFrame.position,
        ),
      );
      const second: IAutoMovieVector3 = add(
        child.neutral.position,
        rotateVector(
          child.neutral.rotation,
          joint.childFrame.position,
        ),
      );
      errors.push(...fail(
        length(
          subtract(first, second),
        ) <= 1e-8,
        `${path}.neutralAnchors`,
      ));
    }
    // A sequential chart names each joint-frame axis once.
    if (joint.order !== undefined)
      errors.push(...fail(
        joint.order.length === 3 &&
          joint.order.every(
            (axis, at, order): boolean => order.indexOf(axis) === at,
          ),
        `${path}.order`,
      ));
    for (const [j, axis] of joint.axes.entries()) {
      const location: string = `${path}.axes[${j}]`;
      errors.push(...fail(
        !joint.axes
          .slice(0, j)
          .some((other): boolean => other.axis === axis.axis),
         `${location}.axis`));
      errors.push(...fail(
        axis.minimum >= -Math.PI &&
          axis.maximum <= Math.PI &&
          axis.minimum <= axis.maximum,
        `${location}.limits`,
      ));
      errors.push(...fail(axis.stiffness >= 0, `${location}.stiffness`));
      errors.push(...fail(axis.damping >= 0, `${location}.damping`));
      errors.push(...fail(
        axis.passiveDamping === undefined || axis.passiveDamping >= 0,
        `${location}.passiveDamping`,
      ));
      errors.push(
        ...fail(axis.maximumTorque > 0, `${location}.maximumTorque`),
      );
      errors.push(...fail(
        axis.reverseTorque === undefined || axis.reverseTorque > 0,
        `${location}.reverseTorque`,
      ));
      errors.push(
        ...fail(axis.channel.trim().length > 0, `${location}.channel`),
      );
      if (axis.sourceDomain !== undefined) {
        const sign: number = axis.coordinateSign ?? 1;
        const low: number = sign === 1 ? axis.minimum : -axis.maximum;
        const high: number = sign === 1 ? axis.maximum : -axis.minimum;
        errors.push(...fail(
          axis.sourceDomain.minimum <= low && high <= axis.sourceDomain.maximum,
          `${location}.sourceDomain`,
        ));
      }
    }
  }
  function parentOf(bone: string): string | undefined {
    return profile.joints
      .filter(
        (joint: IAutoMoviePhysicalJoint): boolean => joint.child === bone,
      )
      .at(-1)?.parent;
  }
  const roots: string[] = bones.filter(
    (bone: string): boolean => parentOf(bone) === undefined,
  );
  errors.push(...fail(roots.length === 1, "joints: exactly one root"));
  for (const bone of bones) {
    const visited: string[] = [];
    let current: string | undefined = bone;
    while (current !== undefined && !visited.includes(current)) {
      visited.push(current);
      current = parentOf(current);
    }
    errors.push(...fail(current === undefined, `joints: cycle at ${bone}`));
  }
  return errors;
}
