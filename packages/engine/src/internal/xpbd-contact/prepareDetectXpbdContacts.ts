import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import type { AutoMovieEnginePhysicsContactTypes } from "../../physics/AutoMovieEnginePhysicsContactTypes";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { physicalShapePenetration } from "../physical-shape/penetration/physicalShapePenetration";
import type { IPhysicalShapePenetration } from "../physical-shape/penetration/IPhysicalShapePenetration";
import { physicalContactPatchRadius } from "./physicalContactPatchRadius";
import { readXpbdContactCandidates } from "./readXpbdContactCandidates";

/**
 * Find the overlapping pairs at the predicted poses and their manifolds: each
 * responding pair contributes one contact per point of its patch
 * (`physicalShapeContactManifold`, features within `band` of the deepest
 * plane), or its nearest-feature witnesses when the patch is a single
 * crossing; a pair with a sensor contributes one overlap record.
 * Parameter filter: The pair filter.
 * Parameter band: Depth below a support plane still counted as touching, metres.
 * Parameter candidates: The overlapping, responding pairs of the predicted
 * poses, ascending `i * n + j`.
 * Returns: The contacts among every collider, in creation order, in pair
 * order; sensors included, flagged by their colliders.
 */
export function prepareDetectXpbdContacts(
  filter: AutoMovieEngineXpbdWorld.Filter,
  band: number,
  candidates: (
    colliders: readonly AutoMovieEngineXpbdCollider[],
  ) => readonly number[] = readXpbdContactCandidates,
): (
  colliders: readonly AutoMovieEngineXpbdCollider[],
) => () => AutoMovieEngineXpbdWorld.IContact[] {
  return (colliders) => {
    const hasRound: boolean = colliders.some(
      ({ shape }): boolean =>
        shape.kind === "sphere" || shape.kind === "capsule",
    );
    const prepared = colliders.map(({ shape, sensor }) => ({
      round: shape.kind === "sphere" || shape.kind === "capsule",
      contact: hasRound ? prepareContact(shape) : null,
      feature: sensor
        ? null
        : AutoMovieEnginePhysics.preparePhysicalShapeContactFeature(
            shape,
            band,
          ),
    }));
    return () => {
      const found: AutoMovieEngineXpbdWorld.IContact[] = [];
      let pair: number = 0;
      for (const candidate of candidates(colliders)) {
        const i: number = Math.floor(candidate / colliders.length);
        const j: number = candidate - i * colliders.length;
        const a: AutoMovieEngineXpbdCollider = colliders[i]!;
        const b: AutoMovieEngineXpbdCollider = colliders[j]!;
        if (!filter(a, b)) continue;
        const first = prepared[i]!;
        const second = prepared[j]!;
        let poseA: IAutoMovieRigidTransform | undefined;
        let poseB: IAutoMovieRigidTransform | undefined;
        let measured: IAutoMoviePhysicalShapePairContact | null;
        if (
          first.contact !== null &&
          second.contact !== null &&
          (first.round || second.round)
        ) {
          const shapeA: ReturnType<typeof AutoMovieEnginePhysics.prepareShapeContact> =
            first.contact();
          const shapeB: ReturnType<typeof AutoMovieEnginePhysics.prepareShapeContact> =
            second.contact();
          poseA = a.bodyPose();
          poseB = b.bodyPose();
          measured = AutoMovieEnginePhysics.readShapePairContact(
            shapeA,
            shapeB,
            poseA,
            poseB,
          );
        } else measured = measurePolytopePair(a, b);
        if (measured === null || measured.distance > 0) continue;
        const patch: AutoMovieEnginePhysicsContactTypes.IPoint[] =
          first.feature === null || second.feature === null
            ? []
            : AutoMovieEnginePhysics.readPhysicalShapeContactManifold(
                band,
                first.feature(poseA ?? a.bodyPose(), measured.normal),
                second.feature(
                  poseB ?? b.bodyPose(),
                  AutoMovieEngineVector3.scale(measured.normal, -1),
                ),
                measured.normal,
              );
        const points: AutoMovieEnginePhysicsContactTypes.IPoint[] = patch.length
          ? patch
          : [{ pointA: measured.pointA, pointB: measured.pointB }];
        const twistRadius: number = physicalContactPatchRadius(
          points.map(
            (
              point: AutoMovieEnginePhysicsContactTypes.IPoint,
            ): IAutoMovieVector3 => point.pointA,
          ),
          measured.normal,
        );
        for (const point of points) {
          const gap: number = AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(point.pointB, point.pointA),
            measured.normal,
          );
          const relative: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            a.body.velocityAtPoint(point.pointA),
            b.body.velocityAtPoint(point.pointB),
          );
          found.push({
            a,
            b,
            pair,
            normal: measured.normal,
            localA: local(a.body, point.pointA),
            localB: local(b.body, point.pointB),
            friction: (a.friction + b.friction) / 2,
            restitution: (a.restitution + b.restitution) / 2,
            normalLambda: 0,
            tangentLambda: { x: 0, y: 0, z: 0 },
            tangentImpulse: 0,
            frictionImpulse: { x: 0, y: 0, z: 0 },
            twistRadius,
            twistLambda: 0,
            twistImpulse: 0,
            approach: AutoMovieEngineVector3.dot(relative, measured.normal),
            separation: gap,
            detected: gap,
            velocityImpulse: 0,
          });
        }
        pair++;
      }
      return found;
    };
  };
}

/**
 * Prepare fixed geometry once and keep any refusal at the first candidate
 * that reaches the pair's narrow phase.
 */
function prepareContact(
  shape: IAutoMoviePhysicalShape,
): () => ReturnType<typeof AutoMovieEnginePhysics.prepareShapeContact> {
  try {
    const prepared = AutoMovieEnginePhysics.prepareShapeContact(shape);
    return () => prepared;
  } catch (error) {
    return () => {
      throw error;
    };
  }
}

/**
 * Two polytopes are tested by GJK and, when they overlap, measured by EPA
 * (physicalShapePenetration).
 */
function measurePolytopePair(
  a: AutoMovieEngineXpbdCollider,
  b: AutoMovieEngineXpbdCollider,
): IAutoMoviePhysicalShapePairContact | null {
  const deep: IPhysicalShapePenetration | null =
    physicalShapePenetration(a.support(), b.support());
  return deep === null
    ? null
    : {
        distance: -deep.depth,
        normal: deep.normal,
        pointA: deep.pointA,
        pointB: deep.pointB,
      };
}

/**
 * A world witness as a body-frame offset from the centre.
 */
function local(
  body: AutoMovieEngineXpbdBody,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(body.orientation),
    AutoMovieEngineVector3.subtract(point, body.center),
  );
}
