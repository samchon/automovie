import type {
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieSolvePhysicalCompliantContacts,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  AutoMovieEngineXpbdBody,
} from "../../physics/AutoMovieEngineXpbdBody";
import type {
  AutoMovieEngineXpbdCollider,
} from "../../physics/AutoMovieEngineXpbdCollider";
import type {
  AutoMovieEngineXpbdWorld,
} from "../../physics/AutoMovieEngineXpbdWorld";
import {
  prepareShapePairContact,
} from "../physical-pair-contact/prepareShapePairContact";
import { readRoundPair } from "../physical-pair-contact/readRoundPair";
import {
  readShapePairContact,
} from "../physical-pair-contact/readShapePairContact";
import { round } from "../physical-pair-contact/round";
import type { ICompliantShape } from "./ICompliantShape";
import { inverseMass } from "./inverseMass";
import { prepareCompliantShape } from "./prepareCompliantShape";
import { received } from "./received";
import { transfer } from "./transfer";
import { add } from "../vectors/vector3";
import { dot } from "../vectors/vector3";
import { length } from "../vectors/vector3";
import { scale as scaleVector3 } from "../vectors/vector3";
import { subtract } from "../vectors/vector3";

export function prepareSolvePhysicalCompliantContacts(
  world: AutoMovieEngineXpbdWorld,
  surfaces: readonly (
    | IAutoMovieSolvePhysicalCompliantContacts.ISurface
    | undefined
  )[],
  dt: number,
): (t: number) => IAutoMovieSolvePhysicalCompliantContacts.IMeasurement[] {
  const mapped: readonly AutoMovieEngineXpbdCollider[] =
    world.colliders.filter(
      (collider) => surfaces[collider.handle] !== undefined,
    );
  const prepared: (ICompliantShape | undefined)[] = [];
  if (
    mapped.some((collider) => collider.sensor) &&
    mapped.some((collider) => surfaces[collider.handle]!.compliance !== 0)
  ) {
    const hasPolytope: boolean = mapped.some(({ shape }) => !round(shape));
    for (const collider of mapped)
      prepared[collider.handle] = prepareCompliantShape(
        collider.shape,
        hasPolytope,
      );
  }
  return (
    t: number,
  ): IAutoMovieSolvePhysicalCompliantContacts.IMeasurement[] => {
    const results: IAutoMovieSolvePhysicalCompliantContacts.IMeasurement[] = [];
    const visited: Map<number, Set<number>> = new Map();
    for (const { a: first, b: second } of world.intersections()) {
      const a: IAutoMovieSolvePhysicalCompliantContacts.ISurface | undefined =
        surfaces[first.handle];
      const b: IAutoMovieSolvePhysicalCompliantContacts.ISurface | undefined =
        surfaces[second.handle];
      if (!a || !b || a.body === b.body) continue;
      const reverse: boolean = a.compliance === 0;
      if (reverse && b.compliance === 0) continue;

      // Index sorted handles as in Bullet 3.25's btHashedOverlappingPairCache.
      // Apply responses in overlap order, with the first admitted direction.
      const low: number = Math.min(first.handle, second.handle);
      const high: number = Math.max(first.handle, second.handle);
      let partners: Set<number> | undefined = visited.get(low);
      if (partners === undefined) {
        partners = new Set();
        visited.set(low, partners);
      } else if (partners.has(high)) continue;
      partners.add(high);

      const measured: IAutoMovieSolvePhysicalCompliantContacts.IMeasurement | null =
        reverse ? respond(second, first, b, a) : respond(first, second, a, b);
      if (measured !== null) results.push(measured);
    }
    return results;

    /*
     * The response of one ordered pair whose first surface is compliant; null
     * when it has none.
     */
    function respond(
      first: AutoMovieEngineXpbdCollider,
      second: AutoMovieEngineXpbdCollider,
      a: IAutoMovieSolvePhysicalCompliantContacts.ISurface,
      b: IAutoMovieSolvePhysicalCompliantContacts.ISurface,
    ): IAutoMovieSolvePhysicalCompliantContacts.IMeasurement | null {
      const handle: number = first.handle;
      const other: number = second.handle;
      const shapeA: ICompliantShape | undefined = prepared[handle];
      const shapeB: ICompliantShape | undefined = prepared[other];
      // A caller can add and step colliders after preparing this reader.
      const contact: IAutoMoviePhysicalShapePairContact =
        shapeA === undefined || shapeB === undefined
          ? prepareShapePairContact(
              first.shape,
              second.shape,
            )(first.bodyPose(), second.bodyPose())
          : shapeA.round !== undefined && shapeB.round !== undefined
            ? readRoundPair(
                shapeA.round(),
                shapeB.round(),
                first.bodyPose(),
                second.bodyPose(),
              )
            : readShapePairContact(
                shapeA.convex!(),
                shapeB.convex!(),
                first.bodyPose(),
                second.bodyPose(),
              );
      if (contact.distance > 0) return null;
      const parentA: AutoMovieEngineXpbdBody = first.parent();
      const parentB: AutoMovieEngineXpbdBody = second.parent();
      const point: IAutoMovieVector3 = scaleVector3(
        add(contact.pointA, contact.pointB),
        0.5,
      );
      const normal: IAutoMovieVector3 = contact.normal;
      const velocity: IAutoMovieVector3 = subtract(
        parentA.velocityAtPoint(point),
        parentB.velocityAtPoint(point),
      );
      const inverse: number =
        inverseMass(parentA, point, normal) + inverseMass(parentB, point, normal);

      if (inverse <= 0) return null;

      // Normalize before adding compliances or multiplying by damping. Dividing
      // the implicit law by compliance first creates infinity/infinity for an
      // otherwise finite stiff limit; this algebra retains that finite limit.
      const compliance: number = Math.max(a.compliance, b.compliance);
      const firstWeight: number = a.compliance / compliance;
      const secondWeight: number = b.compliance / compliance;
      const damping: number =
        (firstWeight * a.damping + secondWeight * b.damping) /
        (firstWeight + secondWeight);
      const coefficient: number = dt * (dt + damping);
      const scale: number = Math.max(compliance, coefficient * inverse);
      const impulse: number = Math.max(
        0,
        ((dt / scale) * -contact.distance +
          (coefficient / scale) * dot(velocity, normal)) /
          ((compliance / scale) * (firstWeight + secondWeight) +
            (coefficient / scale) * inverse),
      );

      if (impulse <= 0) return null;
      const tangent: IAutoMovieVector3 = subtract(
        velocity,
        scaleVector3(
          normal,
          dot(velocity, normal),
        ),
      );
      const speed: number = length(tangent);
      const direction: IAutoMovieVector3 =
        speed > 0
          ? {
              x: tangent.x / speed,
              y: tangent.y / speed,
              z: tangent.z / speed,
            }
          : { x: 0, y: 0, z: 0 };
      const tangentInverse: number =
        inverseMass(parentA, point, direction) +
        inverseMass(parentB, point, direction);
      const friction: number =
        tangentInverse > 0
          ? Math.min(
              (a.friction + b.friction) * 0.5 * impulse,
              speed / tangentInverse,
            )
          : 0;
      const combined: IAutoMovieVector3 = add(
        scaleVector3(normal, impulse),
        scaleVector3(direction, friction),
      );
      const firstImpulse: IAutoMovieVector3 | null = transfer(
        parentA,
        combined,
        -a.gain,
      );
      const secondImpulse: IAutoMovieVector3 | null = transfer(
        parentB,
        combined,
        b.gain,
      );
      if (firstImpulse) parentA.applyImpulseAtPoint(firstImpulse, point);
      if (secondImpulse) parentB.applyImpulseAtPoint(secondImpulse, point);
      return {
        handle,
        other,
        time: t,
        point,
        normal,
        impulse,
        appliedImpulse: {
          a: received(firstImpulse, normal, -1),
          b: received(secondImpulse, normal, 1),
        },
        separation: contact.distance,
      };
    }
  };
}
