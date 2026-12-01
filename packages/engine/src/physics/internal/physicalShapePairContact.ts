import type {
  IAutoMovieClosestSegmentPoints,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePhysicalShapeCapsule,
  IAutoMoviePhysicalShapeNearest,
  IAutoMoviePhysicalShapePairContact,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { closestPointsBetweenSegments } from "../../math/internal/closestPointsBetweenSegments";
import type { AutoMovieEnginePhysicsPairDistanceTypes } from "../AutoMovieEnginePhysicsPairDistanceTypes";
import { physicalShapeBoundsImplementation } from "./physicalShapeBoundsImplementation";
import { physicalShapeNearest } from "./physicalShapeNearest";
import { physicalShapePairDistanceWires } from "./physicalShapePairDistanceWires";
import { physicalShapePenetration } from "./physicalShapePenetration";
import { segmentBoxBound } from "./segmentBoxBound";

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
 * Parameter poseA: The first shape's parent pose, world metres.
 * Parameter shapeA: The first shape.
 * Parameter poseB: The second shape's parent pose, world metres.
 * Parameter shapeB: The second shape.
 * Returns: The contact, world metres.
 */
export function physicalShapePairContact(
  poseA: IAutoMovieRigidTransform,
  shapeA: IAutoMoviePhysicalShape,
  poseB: IAutoMovieRigidTransform,
  shapeB: IAutoMoviePhysicalShape,
): IAutoMoviePhysicalShapePairContact {
  if (round(shapeA) && round(shapeB))
    return roundPair(poseA, shapeA, poseB, shapeB);
  let best: IAutoMoviePhysicalShapePairContact | null = null;
  let core: number = Infinity;
  for (const [pose, shape, otherPose, other, first] of [
    [poseA, shapeA, poseB, shapeB, true],
    [poseB, shapeB, poseA, shapeA, false],
  ] as const) {
    const { centre, rotation }: IFrame = frame(pose, shape);
    const wires: AutoMovieEnginePhysicsPairDistanceTypes.IWires =
      physicalShapePairDistanceWires(shape);
    let bounds: IAutoMoviePhysicalShapeBounds.IResult | undefined;
    for (const [a, b] of wires.segments) {
      const from: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        centre,
        AutoMovieEngineQuaternion.rotateVector(rotation, a),
      );
      const to: IAutoMovieVector3 =
        a === b
          ? from
          : AutoMovieEngineVector3.add(
              centre,
              AutoMovieEngineQuaternion.rotateVector(rotation, b),
            );

      // A wire whose box lies no nearer the other shape's bounds than the
      // best contact found would be passed over below, so it is not read
      // (FCL's distance broad phase, `segmentBoxBound`); the wires keep
      // their order, so the contact is the same to the bit.
      if (best !== null) {
        bounds ??= physicalShapeBoundsImplementation.physicalShapeBounds(
          otherPose,
          other,
        );
        if (segmentBoxBound(bounds, from, to) - wires.radius >= best.distance)
          continue;
      }
      const near: IAutoMoviePhysicalShapeNearest.IResult = physicalShapeNearest(
        otherPose,
        other,
        from,
        to,
      );
      const distance: number = near.distance - wires.radius;
      if (best !== null && distance >= best.distance) continue;

      // The other shape's outward normal points at this wire's shape.
      const own: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        near.at,
        AutoMovieEngineVector3.scale(near.normal, wires.radius),
      );
      core = near.distance;
      best = first
        ? {
            distance,
            normal: AutoMovieEngineVector3.scale(near.normal, -1),
            pointA: own,
            pointB: near.point,
          }
        : { distance, normal: near.normal, pointA: near.point, pointB: own };
    }
  }

  // A wire inside the other solid gives only a lower bound on the depth:
  // the depth is then the cores' Minkowski difference's, by EPA, widened by
  // the round shape's radius.
  if (core <= 0) {
    const deep: physicalShapePenetration.IResult | null =
      physicalShapePenetration(poseA, cored(shapeA), poseB, cored(shapeB));
    if (deep !== null) {
      const radiusA: number = radius(shapeA);
      const radiusB: number = radius(shapeB);
      return {
        distance: -(deep.depth + radiusA + radiusB),
        normal: deep.normal,
        pointA: AutoMovieEngineVector3.addScaled(
          deep.pointA,
          deep.normal,
          radiusA,
        ),
        pointB: AutoMovieEngineVector3.addScaled(
          deep.pointB,
          deep.normal,
          -radiusB,
        ),
      };
    }
  }
  return best!;
}

/*
 * A shape's world frame: its parent pose composed with its own transform.
 */
interface IFrame {
  /*
   * The shape's world centre, metres.
   */
  centre: IAutoMovieVector3;

  /*
   * The shape's world rotation.
   */
  rotation: IAutoMovieQuaternion;
}

/*
 * A shape's world frame, as `physicalShapeBounds` composes it.
 */
function frame(
  pose: IAutoMovieRigidTransform,
  shape: IAutoMoviePhysicalShape,
): IFrame {
  return {
    centre: AutoMovieEngineVector3.add(
      pose.position,
      AutoMovieEngineQuaternion.rotateVector(
        pose.rotation,
        shape.transform.position,
      ),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(
      pose.rotation,
      shape.transform.rotation,
    ),
  };
}

/*
 * Whether a shape is a core swept by a ball: a sphere or a capsule.
 */
function round(
  shape: IAutoMoviePhysicalShape,
): shape is IAutoMoviePhysicalShapeSphere | IAutoMoviePhysicalShapeCapsule {
  return shape.kind === "sphere" || shape.kind === "capsule";
}

/*
 * The ball radius a shape is swept by; zero for a polytope.
 */
function radius(shape: IAutoMoviePhysicalShape): number {
  return round(shape) ? shape.radius : 0;
}

/*
 * A shape's core: a round shape without its ball, whose support is its centre
 * or its axis end (`physicalShapeSupport`); a polytope as it is.
 */
function cored(shape: IAutoMoviePhysicalShape): IAutoMoviePhysicalShape {
  return round(shape) ? { ...shape, radius: 0 } : shape;
}

/*
 * The closed-form contact of two round shapes. Where the cores meet, no
 * direction is nearest: crossing axes take their common perpendicular, turned
 * from the first centre toward the second, and otherwise the first capsule's
 * local X axis, or the first sphere's, which is perpendicular to every capsule
 * axis it lies along, as `physicalShapeNearest` chooses for a core it meets.
 */
function roundPair(
  poseA: IAutoMovieRigidTransform,
  shapeA: IAutoMoviePhysicalShapeSphere | IAutoMoviePhysicalShapeCapsule,
  poseB: IAutoMovieRigidTransform,
  shapeB: IAutoMoviePhysicalShapeSphere | IAutoMoviePhysicalShapeCapsule,
): IAutoMoviePhysicalShapePairContact {
  const a: IFrame = frame(poseA, shapeA);
  const b: IFrame = frame(poseB, shapeB);
  const [a0, a1]: [IAutoMovieVector3, IAutoMovieVector3] = axis(a, shapeA);
  const [b0, b1]: [IAutoMovieVector3, IAutoMovieVector3] = axis(b, shapeB);
  const closest: IAutoMovieClosestSegmentPoints = closestPointsBetweenSegments(
    a0,
    a1,
    b0,
    b1,
  );
  let normal: IAutoMovieVector3;
  if (closest.distance > 1e-12)
    normal = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(closest.pointB, closest.pointA),
      1 / closest.distance,
    );
  else {
    const spanA: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(a1, a0);
    const spanB: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b1, b0);
    const common: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      spanA,
      spanB,
    );
    const sine: number = AutoMovieEngineVector3.length(common);
    if (
      sine >
      1e-12 *
        AutoMovieEngineVector3.length(spanA) *
        AutoMovieEngineVector3.length(spanB)
    ) {
      const toward: number = AutoMovieEngineVector3.dot(
        common,
        AutoMovieEngineVector3.subtract(b.centre, a.centre),
      );
      normal = AutoMovieEngineVector3.scale(
        common,
        (toward < 0 ? -1 : 1) / sine,
      );
    } else
      normal = AutoMovieEngineQuaternion.rotateVector(
        shapeA.kind === "sphere" && shapeB.kind === "capsule"
          ? b.rotation
          : a.rotation,
        { x: 1, y: 0, z: 0 },
      );
  }
  return {
    distance: closest.distance - shapeA.radius - shapeB.radius,
    normal,
    pointA: AutoMovieEngineVector3.addScaled(
      closest.pointA,
      normal,
      shapeA.radius,
    ),
    pointB: AutoMovieEngineVector3.addScaled(
      closest.pointB,
      normal,
      -shapeB.radius,
    ),
  };
}

/*
 * A round shape's core as world segment ends: a sphere's centre twice, a
 * capsule's axis ends along its local Y.
 */
function axis(
  at: IFrame,
  shape: IAutoMoviePhysicalShapeSphere | IAutoMoviePhysicalShapeCapsule,
): [IAutoMovieVector3, IAutoMovieVector3] {
  if (shape.kind === "sphere") return [at.centre, at.centre];
  const half: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    at.rotation,
    { x: 0, y: shape.halfLength, z: 0 },
  );
  return [
    AutoMovieEngineVector3.subtract(at.centre, half),
    AutoMovieEngineVector3.add(at.centre, half),
  ];
}
