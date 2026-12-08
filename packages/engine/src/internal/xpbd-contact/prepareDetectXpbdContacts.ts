import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import type { AutoMovieEnginePhysicsContactTypes } from "../../physics/AutoMovieEnginePhysicsContactTypes";
import type { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { readShapePairContact } from "../physical-pair-contact/readShapePairContact";
import { preparePhysicalShapeContactFeature } from "../physical-shape-manifold/preparePhysicalShapeContactFeature";
import { readPhysicalShapeContactManifold } from "../physical-shape-manifold/readPhysicalShapeContactManifold";
import type { IPhysicalShapePenetration } from "../physical-shape/penetration/IPhysicalShapePenetration";
import { physicalShapePenetration } from "../physical-shape/penetration/physicalShapePenetration";
import { preparePlaceShapeSupport } from "../physical-shape/support/preparePlaceShapeSupport";
import { prepareReadShapeSupport } from "../physical-shape/support/prepareReadShapeSupport";
import { localDetectXpbdContacts } from "./localDetectXpbdContacts";
import { physicalContactPatchRadius } from "./physicalContactPatchRadius";
import { prepareDetectXpbdContactsContact } from "./prepareDetectXpbdContactsContact";
import { readXpbdContactCandidates } from "./readXpbdContactCandidates";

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
    const n: number = colliders.length;
    const hasRound: boolean = colliders.some(
      ({ shape }): boolean =>
        shape.kind === "sphere" || shape.kind === "capsule",
    );
    const prepared = colliders.map(({ shape, sensor }) => {
      const round: boolean =
        shape.kind === "sphere" || shape.kind === "capsule";
      const place = preparePlaceShapeSupport(shape);
      const read = prepareReadShapeSupport(shape);
      return {
        round,
        contact: hasRound ? prepareDetectXpbdContactsContact(shape) : null,
        support: (
          pose: IAutoMovieRigidTransform,
        ): ((direction: IAutoMovieVector3) => IAutoMovieVector3) =>
          read(place(pose)),
        feature: sensor
          ? null
          : preparePhysicalShapeContactFeature(shape, band),
      };
    });
    const poseStamp: Int32Array = new Int32Array(n);
    const supportStamp: Int32Array = new Int32Array(n);
    const poses: (IAutoMovieRigidTransform | undefined)[] = new Array(n);
    const supports: (
      | ((direction: IAutoMovieVector3) => IAutoMovieVector3)
      | undefined
    )[] = new Array(n);
    let stamp: number = 0;

    return (boxes: readonly IAutoMoviePhysicalShapeBounds.IResult[]) => {
      stamp++;
      const found: AutoMovieEngineXpbdWorld.IContact[] = [];
      let pair: number = 0;
      const list: readonly number[] = candidates(colliders, boxes);
      for (let c: number = 0; c < list.length; c++) {
        const candidate: number = list[c]!;
        const i: number = Math.floor(candidate / n);
        const j: number = candidate - i * n;
        const a: AutoMovieEngineXpbdCollider = colliders[i]!;
        const b: AutoMovieEngineXpbdCollider = colliders[j]!;
        if (!filter(a, b)) continue;
        const first = prepared[i]!;
        const second = prepared[j]!;
        let poseA: IAutoMovieRigidTransform;
        if (poseStamp[i] === stamp) poseA = poses[i]!;
        else {
          poseA = a.bodyPose();
          poses[i] = poseA;
          poseStamp[i] = stamp;
        }
        let poseB: IAutoMovieRigidTransform;
        if (poseStamp[j] === stamp) poseB = poses[j]!;
        else {
          poseB = b.bodyPose();
          poses[j] = poseB;
          poseStamp[j] = stamp;
        }
        let measured: IAutoMoviePhysicalShapePairContact | null;
        if (
          first.contact !== null &&
          second.contact !== null &&
          (first.round || second.round)
        ) {
          const shapeA: ReturnType<
            typeof AutoMovieEnginePhysics.prepareShapeContact
          > = first.contact();
          const shapeB: ReturnType<
            typeof AutoMovieEnginePhysics.prepareShapeContact
          > = second.contact();
          measured = readShapePairContact(shapeA, shapeB, poseA, poseB);
        } else {
          let supportA: (direction: IAutoMovieVector3) => IAutoMovieVector3;
          if (supportStamp[i] === stamp) supportA = supports[i]!;
          else {
            supportA = first.support(poseA);
            supports[i] = supportA;
            supportStamp[i] = stamp;
          }
          let supportB: (direction: IAutoMovieVector3) => IAutoMovieVector3;
          if (supportStamp[j] === stamp) supportB = supports[j]!;
          else {
            supportB = second.support(poseB);
            supports[j] = supportB;
            supportStamp[j] = stamp;
          }
          const deep: IPhysicalShapePenetration | null =
            physicalShapePenetration(supportA, supportB);
          measured =
            deep === null
              ? null
              : {
                  distance: -deep.depth,
                  normal: deep.normal,
                  pointA: deep.pointA,
                  pointB: deep.pointB,
                };
        }
        if (measured === null || measured.distance > 0) continue;
        const normal: IAutoMovieVector3 = measured.normal;
        const nx: number = normal.x;
        const ny: number = normal.y;
        const nz: number = normal.z;
        const patch: AutoMovieEnginePhysicsContactTypes.IPoint[] =
          first.feature === null || second.feature === null
            ? []
            : readPhysicalShapeContactManifold(
                band,
                first.feature(poseA, normal),
                second.feature(poseB, {
                  x: nx * -1,
                  y: ny * -1,
                  z: nz * -1,
                }),
                normal,
              );
        const points: AutoMovieEnginePhysicsContactTypes.IPoint[] = patch.length
          ? patch
          : [{ pointA: measured.pointA, pointB: measured.pointB }];
        let twistRadius: number = 0;
        const pointCount: number = points.length;
        if (pointCount >= 2) {
          const patchA: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(
            pointCount,
          );
          for (let p: number = 0; p < pointCount; p++)
            patchA[p] = points[p]!.pointA;
          twistRadius = physicalContactPatchRadius(patchA, normal);
        }
        const friction: number = (a.friction + b.friction) / 2;
        const restitution: number = (a.restitution + b.restitution) / 2;
        for (let p: number = 0; p < pointCount; p++) {
          const point: AutoMovieEnginePhysicsContactTypes.IPoint = points[p]!;
          const pA: IAutoMovieVector3 = point.pointA;
          const pB: IAutoMovieVector3 = point.pointB;
          const gap: number =
            (pB.x - pA.x) * nx + (pB.y - pA.y) * ny + (pB.z - pA.z) * nz;
          const vA: IAutoMovieVector3 = a.body.velocityAtPoint(pA);
          const vB: IAutoMovieVector3 = b.body.velocityAtPoint(pB);
          const approach: number =
            (vA.x - vB.x) * nx + (vA.y - vB.y) * ny + (vA.z - vB.z) * nz;
          found.push({
            a,
            b,
            pair,
            normal,
            localA: localDetectXpbdContacts(a.body, pA),
            localB: localDetectXpbdContacts(b.body, pB),
            friction,
            restitution,
            normalLambda: 0,
            tangentLambda: { x: 0, y: 0, z: 0 },
            tangentImpulse: 0,
            frictionImpulse: { x: 0, y: 0, z: 0 },
            twistRadius,
            twistLambda: 0,
            twistImpulse: 0,
            approach,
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
