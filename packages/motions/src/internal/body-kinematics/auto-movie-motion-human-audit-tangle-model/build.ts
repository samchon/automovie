import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanColliderBound } from "../../collider-placement/bounds/HumanColliderBound";
import { HumanColliderCorners } from "../../collider-placement/bounds/HumanColliderCorners";
import { prepareHumanColliderPlacement } from "../../collider-placement/prepareHumanColliderPlacement";
import { prepareStandStance } from "../../foot-support/prepareStandStance";
import { ORIGIN } from "../../reference-frames/ORIGIN";
import type { IHumanPoseBones } from "../IHumanPoseBones";
import { preparePoseBones } from "../preparePoseBones";
import { prepareResolveHumanPosture } from "../prepareResolveHumanPosture";
import { baselines } from "./baselines";
import { group as autoMovieMotionHumanAuditTangleModelGroup } from "./group";

/*
 * The per-body model the tangle audit (`AutoMovieMotionHumanAuditTangle`) reads
 * a pose against: each collider segment's probes and bounding sphere, which
 * pairs of segments are one part or share a joint, the two reference postures,
 * and how deep a probe lies in another segment beyond what the reference
 * postures already show.
 *
 * The reasons for the probes, the related pairs and the reference depths are
 * stated on the audit; this holds their construction and the depth arithmetic.
 */

/**
 * Build a body's model, once, when the body is made
 * (`AutoMovieMotionHumanBody.create`); every reader reads the body's record
 * (`IAutoMovieMotionHumanBody.tangle`).
 * Parameter body: The body's record with its quiet stance solved.
 * Returns: The model, every ordered pair's reference depths included.
 */
export function build(
  body: IAutoMovieMotionHumanBody,
): IAutoMovieMotionHumanAuditTangleModel.IModel {
  const parent: (AutoMovieHumanoidBone | null | undefined)[] = [];
  const children: (AutoMovieHumanoidBone[] | undefined)[] = [];
  for (const bone of body.skeleton.bones as IAutoMovieBone[]) {
    parent[AutoMovieEngineBoneIndex[bone.bone]] = bone.parent;
    if (bone.parent !== null)
      children[AutoMovieEngineBoneIndex[bone.parent]] = [
        ...(children[AutoMovieEngineBoneIndex[bone.parent]] ?? []),
        bone.bone,
      ];
  }
  const bones: IHumanPoseBones = preparePoseBones(body);
  const place: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(body);
  const rest: IAutoMovieMotionHumanColliders.IPlaced[] = place(
    bones({ skeleton: body.skeleton.id, root: null, joints: [] }),
  );
  const parts: IAutoMovieMotionHumanAuditTangleModel.IPart[] = rest.map(
    (
      p: IAutoMovieMotionHumanColliders.IPlaced,
    ): IAutoMovieMotionHumanAuditTangleModel.IPart => {
      const probes: IAutoMovieVector3[] = [];
      for (const shape of p.shapes)
        for (const corner of HumanColliderCorners(shape))
          probes.push(
            AutoMovieEngineVector3.add(
              shape.transform.position,
              AutoMovieEngineQuaternion.rotateVector(
                shape.transform.rotation,
                corner,
              ),
            ),
          );
      const surface: number = probes.length;
      const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        p.pose.rotation,
      );
      const joint: IAutoMovieVector3 =
        body.rest[AutoMovieEngineBoneIndex[p.bone]]!;
      for (const child of children[AutoMovieEngineBoneIndex[p.bone]] ?? [])
        for (const share of [0.25, 0.5, 0.75])
          probes.push(
            AutoMovieEngineQuaternion.rotateVector(
              inverse,
              AutoMovieEngineVector3.subtract(
                AutoMovieEngineVector3.add(
                  joint,
                  AutoMovieEngineVector3.scale(
                    AutoMovieEngineVector3.subtract(
                      body.rest[AutoMovieEngineBoneIndex[child]]!,
                      joint,
                    ),
                    share,
                  ),
                ),
                p.pose.position,
              ),
            ),
          );
      let centre: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      for (const probe of probes)
        centre = AutoMovieEngineVector3.add(
          centre,
          AutoMovieEngineVector3.scale(probe, 1 / probes.length),
        );
      let radius: number = 0;
      for (const probe of probes)
        radius = Math.max(
          radius,
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(probe, centre),
          ),
        );

      // The farthest a probe, or a shape's bounding sphere as the depth
      // reader places it, lies from the segment's origin.
      let extent: number = 0;
      for (const probe of probes)
        extent = Math.max(extent, AutoMovieEngineVector3.length(probe));
      for (const shape of p.shapes) {
        const ball: IAutoMovieMotionHumanColliders.IBall =
          HumanColliderBound(shape);
        extent = Math.max(
          extent,
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.add(
              shape.transform.position,
              AutoMovieEngineQuaternion.rotateVector(
                shape.transform.rotation,
                ball.centre,
              ),
            ),
          ) + ball.radius,
        );
      }
      // The farthest a probe lies outside the segment's own shapes, read in
      // the segment's frame by the shapes' exact distance.
      let offset: number = 0;
      if (probes.length !== 0) {
        const distances = p.shapes.map((shape) =>
          AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape)(ORIGIN),
        );
        for (const probe of probes) {
          let near: number = Infinity;
          for (const distance of distances)
            near = Math.min(near, distance(probe, probe));
          if (near < Infinity) offset = Math.max(offset, near);
        }
      }
      return {
        bone: p.bone,
        shapes: p.shapes,
        probes,
        surface,
        centre,
        radius,
        extent,
        offset,
      };
    },
  );

  // The nearest ancestor of a bone that carries a collider: the joint its
  // collider meets, skipping bones (a clavicle) that have none.
  const placedAt: IAutoMovieMotionHumanAuditTangleModel.IPart[] = [];
  for (const part of parts)
    placedAt[AutoMovieEngineBoneIndex[part.bone]] = part;
  function above(bone: AutoMovieHumanoidBone): AutoMovieHumanoidBone | null {
    let up: AutoMovieHumanoidBone | null =
      parent[AutoMovieEngineBoneIndex[bone]] ?? null;
    while (
      up !== null &&
      placedAt[AutoMovieEngineBoneIndex[up]] === undefined
    )
      up = parent[AutoMovieEngineBoneIndex[up]] ?? null;
    return up;
  }
  // A digit hung directly on the hand (the thumb's metacarpal at the
  // carpometacarpal joint, the fingers' proximal phalanges) rides the
  // carpus the wrist joins to the forearm: a flat hand on a flexed wrist
  // brings the thumb's metacarpal base into the forearm's distal end, so
  // such a digit shares the wrist with the forearm as the hand does.
  function wrist(
    digit: IAutoMovieMotionHumanAuditTangleModel.IPart,
    forearm: IAutoMovieMotionHumanAuditTangleModel.IPart,
  ): boolean {
    const hand: IAutoMovieMotionHumanAuditTangleModel.IPart | undefined =
      placedAt[AutoMovieEngineBoneIndex[autoMovieMotionHumanAuditTangleModelGroup(
        digit.bone,
      )]];
    return (
      hand !== undefined &&
      hand.bone !== digit.bone &&
      above(digit.bone) === hand.bone &&
      above(hand.bone) === forearm.bone
    );
  }
  const related: boolean[][] = parts.map(
    (a: IAutoMovieMotionHumanAuditTangleModel.IPart): boolean[] =>
      parts.map(
        (b: IAutoMovieMotionHumanAuditTangleModel.IPart): boolean =>
          a.bone === b.bone ||
          above(a.bone) === b.bone ||
          above(b.bone) === a.bone ||
          autoMovieMotionHumanAuditTangleModelGroup(a.bone) === autoMovieMotionHumanAuditTangleModelGroup(b.bone) ||
          wrist(a, b) ||
          wrist(b, a),
      ),
  );
  // The stand law prepares its arm swing through this audit (#4191).
  // Keep the solved pose alongside the colliders for that same baseline.
  const stancePose: IAutoMoviePose = prepareResolveHumanPosture(body)(
    prepareStandStance(body)({ x: 0, y: 0, z: 0 }, 0, body.relaxed),
  ).pose;
  const stance: IAutoMovieMotionHumanColliders.IPlaced[] = place(
    bones(stancePose),
  );
  function arm(
    upper: AutoMovieHumanoidBone,
    lower: AutoMovieHumanoidBone,
    hand: AutoMovieHumanoidBone,
  ): boolean[] {
    return parts.map(
      (p: IAutoMovieMotionHumanAuditTangleModel.IPart): boolean =>
        p.bone === upper || p.bone === lower || autoMovieMotionHumanAuditTangleModelGroup(p.bone) === hand,
    );
  }
  return {
    parts,
    related,
    arms: {
      left: arm("leftUpperArm", "leftLowerArm", "leftHand"),
      right: arm("rightUpperArm", "rightLowerArm", "rightHand"),
    },
    rest,
    stance,
    stancePose,
    baseline: baselines(parts, rest, stance),
  };
}
