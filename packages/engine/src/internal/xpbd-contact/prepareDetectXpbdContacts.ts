import type { IAutoMoviePhysicalShapeBounds, IAutoMoviePhysicalShapePairContact, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import type { AutoMovieEnginePhysicsContactTypes } from "../../physics/AutoMovieEnginePhysicsContactTypes";
import type { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { physicalContactPatchRadius } from "./physicalContactPatchRadius";
import { readXpbdContactCandidates } from "./readXpbdContactCandidates";
import { dot as dotVector3 } from "../vectors/vector3/dot";
import { scale as scaleVector3 } from "../vectors/vector3/scale";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";
import { preparePhysicalShapeContactFeature } from "../physical-shape-manifold/preparePhysicalShapeContactFeature";
import { readPhysicalShapeContactManifold } from "../physical-shape-manifold/readPhysicalShapeContactManifold";
import { readShapePairContact } from "../physical-pair-contact/readShapePairContact";
import { localDetectXpbdContacts } from "./localDetectXpbdContacts";
import { measurePolytopePair } from "./measurePolytopePair";
import { prepareDetectXpbdContactsContact } from "./prepareDetectXpbdContactsContact";

/**
 * Find the overlapping pairs at the predicted poses and their manifolds: each
 * responding pair contributes one contact per point of its patch
 * (`physicalShapeContactManifold`, features within `band` of the deepest
 * plane), or its nearest-feature witnesses when the patch is a single
 * crossing; a pair with a sensor contributes one overlap record.
 * @param filter The pair filter.
 * @param band Depth below a support plane still counted as touching, metres.
 * @param candidates The overlapping, responding pairs of the predicted
 * poses, ascending `i * n + j`, from the colliders and their bounds.
 * @returns From the predicted bounds by creation index, the contacts among
 * every collider, in creation order, in pair order; sensors included,
 * flagged by their colliders.
 */
export function prepareDetectXpbdContacts(
  filter: AutoMovieEngineXpbdWorld.Filter,
  band: number,
  candidates: (
    colliders: readonly AutoMovieEngineXpbdCollider[],
    boxes: readonly IAutoMoviePhysicalShapeBounds.IResult[],
  ) => readonly number[] = readXpbdContactCandidates,
): (
  colliders: readonly AutoMovieEngineXpbdCollider[],
) => (
  boxes: readonly IAutoMoviePhysicalShapeBounds.IResult[],
) => AutoMovieEngineXpbdWorld.IContact[] {
  return (colliders) => {
    const hasRound: boolean = colliders.some(
      ({ shape }): boolean =>
        shape.kind === "sphere" || shape.kind === "capsule",
    );
    const prepared = colliders.map(({ shape, sensor }) => ({
      round: shape.kind === "sphere" || shape.kind === "capsule",
      contact: hasRound ? prepareDetectXpbdContactsContact(shape) : null,
      feature: sensor
        ? null
        : preparePhysicalShapeContactFeature(
            shape,
            band,
          ),
    }));
    return (boxes: readonly IAutoMoviePhysicalShapeBounds.IResult[]) => {
      const found: AutoMovieEngineXpbdWorld.IContact[] = [];
      let pair: number = 0;
      for (const candidate of candidates(colliders, boxes)) {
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
          measured = readShapePairContact(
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
            : readPhysicalShapeContactManifold(
                band,
                first.feature(poseA ?? a.bodyPose(), measured.normal),
                second.feature(
                  poseB ?? b.bodyPose(),
                  scaleVector3(measured.normal, -1),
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
          const gap: number = dotVector3(
            subtractVector3(point.pointB, point.pointA),
            measured.normal,
          );
          const relative: IAutoMovieVector3 = subtractVector3(
            a.body.velocityAtPoint(point.pointA),
            b.body.velocityAtPoint(point.pointB),
          );
          found.push({
            a,
            b,
            pair,
            normal: measured.normal,
            localA: localDetectXpbdContacts(a.body, point.pointA),
            localB: localDetectXpbdContacts(b.body, point.pointB),
            friction: (a.friction + b.friction) / 2,
            restitution: (a.restitution + b.restitution) / 2,
            normalLambda: 0,
            tangentLambda: { x: 0, y: 0, z: 0 },
            tangentImpulse: 0,
            frictionImpulse: { x: 0, y: 0, z: 0 },
            twistRadius,
            twistLambda: 0,
            twistImpulse: 0,
            approach: dotVector3(relative, measured.normal),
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
