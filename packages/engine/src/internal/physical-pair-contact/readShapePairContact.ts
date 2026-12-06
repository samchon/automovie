import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePhysicalShapeNearest,
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { segmentBoxBound } from "../physical-geometry/segmentBoxBound";
import type {
  IPhysicalShapeFrame,
} from "../physical-shape/frame/IPhysicalShapeFrame";
import { physicalBoxEdges } from "../physical-shape/pair/physicalBoxEdges";
import type {
  IPhysicalShapePenetration,
} from "../physical-shape/penetration/IPhysicalShapePenetration";
import {
  physicalShapePenetration,
} from "../physical-shape/penetration/physicalShapePenetration";
import {
  placePhysicalShapeSupportFrame,
} from "../physical-shape/support/placePhysicalShapeSupportFrame";
import { CONTACT_BOX_CORNERS } from "./CONTACT_BOX_CORNERS";
import { CONTACT_SUPPORT_FRAME } from "./CONTACT_SUPPORT_FRAME";
import type { IShapeContact } from "./IShapeContact";
import { SHAPE_NEAREST_AT } from "./SHAPE_NEAREST_AT";
import type { ShapeNearestAt } from "./ShapeNearestAt";
import { readRoundPair } from "./readRoundPair";
import { add } from "../vectors/vector3";
import { addScaled } from "../vectors/vector3";
import { rotateVector } from "../rotation/quaternion";
import { scale } from "../vectors/vector3";
import { subtract } from "../vectors/vector3";

export function readShapePairContact(
  a: IShapeContact,
  b: IShapeContact,
  poseA: IAutoMovieRigidTransform,
  poseB: IAutoMovieRigidTransform,
  placedBounds?: readonly [
    IAutoMoviePhysicalShapeBounds.IResult,
    IAutoMoviePhysicalShapeBounds.IResult,
  ],
): IAutoMoviePhysicalShapePairContact {
  if (a.round !== null && b.round !== null)
    return readRoundPair(a.round, b.round, poseA, poseB);
  const radiusA: number = a.radius;
  const radiusB: number = b.radius;
  /*
   * The contact between two convex colliders: their signed distance, the unit
   * normal from the first toward the second and each one's surface witness.
   *
   * A sphere is its centre and a capsule its axis segment, each swept by a ball
   * of its radius, so two round shapes are closed form at every depth: their
   * Minkowski difference is the difference of their cores (a point, a segment or
   * a parallelogram, all flat or lower) swept by a ball of the summed radius,
   * whose nearest boundary point to the origin lies the summed radius beyond the
   * cores' closest points (`closestPointsBetweenSegments`). The signed distance
   * is the cores' distance less both radii, and the normal runs between the
   * cores' closest points.
   *
   * Otherwise two convex solids come nearest on a vertex or an edge of one of
   * them, or on the axis of a round one (Ericson, "Real-Time Collision
   * Detection", 2005, ch. 5 and 9), so the contact is the least, over both
   * shapes' wire frames (`physicalShapePairDistanceWires`), of the wire's signed
   * distance to the other solid (`physicalShapeNearest`) less the wire's radius.
   * The witness on the other solid is its nearest surface point; the witness on
   * the wire's own shape lies one radius from the wire toward it. Overlapping, a
   * wire whose core lies inside the other solid bounds the depth only from
   * below, so the depth, direction and witnesses are the Expanding Polytope
   * Algorithm's (`physicalShapePenetration`) on the two cores, a round shape's
   * point or segment in place of its body, with the round radius added back
   * along the normal: the difference of a polytope and a swept core is the
   * polytope difference swept by the ball, so this is exact, and EPA sees only
   * polytopes, on which its tolerance is reached. A round wire whose core stays
   * outside keeps the exact core distance less its radius.
   * @param poseA The first shape's parent pose, world metres.
   * @param shapeA The first shape.
   * @param poseB The second shape's parent pose, world metres.
   * @param shapeB The second shape.
   * @returns The contact, world metres.
   */
  let best: IAutoMoviePhysicalShapePairContact | null = null;
  let core: number = Infinity;
  let frameA: IPhysicalShapeFrame | undefined;
  let frameB: IPhysicalShapeFrame | undefined;
  for (const first of [true, false]) {
    const {
      frame,
      wires,
      [CONTACT_BOX_CORNERS]: localCorners,
      [CONTACT_SUPPORT_FRAME]: shareFrame,
    }: IShapeContact = first ? a : b;
    const { bounds: boundsAt, nearest }: IShapeContact = first ? b : a;
    const nearestAt: ShapeNearestAt | undefined = nearest[SHAPE_NEAREST_AT];
    const pose: IAutoMovieRigidTransform = first ? poseA : poseB;
    const otherPose: IAutoMovieRigidTransform = first ? poseB : poseA;
    const placed: IPhysicalShapeFrame = frame(pose);
    const { centre, rotation }: IPhysicalShapeFrame = placed;
    if (shareFrame === true) {
      if (first) frameA = placed;
      else frameB = placed;
    }
    let bounds: IAutoMoviePhysicalShapeBounds.IResult | undefined =
      placedBounds?.[first ? 1 : 0];
    let readNearest: ReturnType<ShapeNearestAt> | undefined;
    const corners: IAutoMovieVector3[] | undefined = localCorners?.map(place);
    let edge: number = 0;
    for (const [a, b] of wires.segments) {
      let from: IAutoMovieVector3;
      let to: IAutoMovieVector3;
      if (corners === undefined) {
        from = place(a);
        to = a === b ? from : place(b);
      } else {
        const [i, j] =
          physicalBoxEdges[edge++]!;
        from = corners[i]!;
        to = corners[j]!;
      }

      // A wire whose box lies no nearer the other shape's bounds than the
      // best contact found would be passed over below, so it is not read
      // (FCL's distance broad phase, `segmentBoxBound`); the wires keep
      // their order, so the contact is the same to the bit.
      if (best !== null) {
        if (bounds === undefined) bounds = boundsAt(otherPose);
        if (segmentBoxBound(bounds, from, to) - wires.radius >= best.distance)
          continue;
      }
      // Every wire in this pass reads the same target pose. Bind it only
      // when the first wire needs an exact witness.
      const near: IAutoMoviePhysicalShapeNearest.IResult =
        nearestAt === undefined
          ? nearest(otherPose, from, to)
          : (readNearest ??= nearestAt(otherPose))(from, to);
      const distance: number = near.distance - wires.radius;
      if (best !== null && distance >= best.distance) continue;

      // The other shape's outward normal points at this wire's shape.
      const own: IAutoMovieVector3 = subtract(
        near.at,
        scale(near.normal, wires.radius),
      );
      core = near.distance;
      best = first
        ? {
            distance,
            normal: scale(near.normal, -1),
            pointA: own,
            pointB: near.point,
          }
        : { distance, normal: near.normal, pointA: near.point, pointB: own };
    }

    function place(local: IAutoMovieVector3): IAutoMovieVector3 {
      return add(
        centre,
        rotateVector(rotation, local),
      );
    }
  }

  // A wire inside the other solid gives only a lower bound on the depth:
  // the depth is then the cores' Minkowski difference's, by EPA, widened by
  // the round shape's radius.
  if (core <= 0) {
    const deep: IPhysicalShapePenetration | null =
      physicalShapePenetration(
        a.support(
          frameA === undefined
            ? a.place(poseA)
            : placePhysicalShapeSupportFrame(
                frameA.rotation,
                frameA.centre,
              ),
        ),
        b.support(
          frameB === undefined
            ? b.place(poseB)
            : placePhysicalShapeSupportFrame(
                frameB.rotation,
                frameB.centre,
              ),
        ),
      );
    if (deep !== null) {
      return {
        distance: -(deep.depth + radiusA + radiusB),
        normal: deep.normal,
        pointA: addScaled(
          deep.pointA,
          deep.normal,
          radiusA,
        ),
        pointB: addScaled(
          deep.pointB,
          deep.normal,
          -radiusB,
        ),
      };
    }
  }
  return best!;
}
