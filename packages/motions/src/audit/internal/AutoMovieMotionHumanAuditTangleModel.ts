import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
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
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareStandStance } from "../../internal/foot-support/prepareStandStance";
import { HumanColliderBound } from "../../internal/collider-placement/bounds/HumanColliderBound";
import { HumanColliderCorners } from "../../internal/collider-placement/bounds/HumanColliderCorners";
import type { IHumanPoseBones } from "../../internal/body-kinematics/IHumanPoseBones";
import { prepareHumanColliderPlacement } from "../../internal/collider-placement/prepareHumanColliderPlacement";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import { prepareMotionHumanAuditDepths } from "../../internal/collider-audit/prepareMotionHumanAuditDepths";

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
export namespace AutoMovieMotionHumanAuditTangleModel {
  /*
   * The part of the body a bone belongs to when several bones are one part: a
   * hand with its fingers, a foot with its toes.
   * Parameter bone: The bone.
   * Returns: The part's name; the bone's own otherwise.
   */
  export function group(bone: AutoMovieHumanoidBone): AutoMovieHumanoidBone {
    const left: boolean = bone.startsWith("left");
    if (!left && !bone.startsWith("right")) return bone;
    if (bone.endsWith("Hand") || DIGIT.test(bone))
      return left ? "leftHand" : "rightHand";
    if (bone.endsWith("Foot") || bone.endsWith("Toes"))
      return left ? "leftFoot" : "rightFoot";
    return bone;
  }

  /*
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
        placedAt[AutoMovieEngineBoneIndex[group(digit.bone)]];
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
            group(a.bone) === group(b.bone) ||
            wrist(a, b) ||
            wrist(b, a),
        ),
    );
    const stance: IAutoMovieMotionHumanColliders.IPlaced[] = place(
      bones(
        prepareResolveHumanPosture(body)(
          // `stand.posture`'s quiet stance, read from its lower owners: the
          // stand law prepares its arm swing through this audit (#4191).
          prepareStandStance(body)({ x: 0, y: 0, z: 0 }, 0, body.relaxed),
        ).pose,
      ),
    );
    function arm(
      upper: AutoMovieHumanoidBone,
      lower: AutoMovieHumanoidBone,
      hand: AutoMovieHumanoidBone,
    ): boolean[] {
      return parts.map(
        (p: IAutoMovieMotionHumanAuditTangleModel.IPart): boolean =>
          p.bone === upper || p.bone === lower || group(p.bone) === hand,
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
      baseline: baselines(parts, rest, stance),
    };
  }

  /*
   * A placed segment's bounding-sphere centre.
   * Parameter part: Its part in the model.
   * Returns: The reader of the centre at the segment's placement, world metres.
   */
  export function prepareCentre(
    part: IAutoMovieMotionHumanAuditTangleModel.IPart,
  ): (p: IAutoMovieMotionHumanColliders.IPlaced) => IAutoMovieVector3 {
    const { centre }: IAutoMovieMotionHumanAuditTangleModel.IPart = part;
    return (p: IAutoMovieMotionHumanColliders.IPlaced): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        p.pose.position,
        AutoMovieEngineQuaternion.rotateVector(p.pose.rotation, centre),
      );
  }

  /*
   * Each probe of segment `i`'s reference depth in segment `j`: the depth it
   * may keep there before the audit reads it as a tangle, which a planner keeps
   * its probes within.
   * Parameter m: The body's model.
   * Parameter i: The segment whose probes are read.
   * Parameter j: The segment they are read in.
   * Returns: Metres per probe, the model's own record; `Infinity` for a corner
   * of a pair whose colliders overlap past the skin by their build.
   */
  export function reference(
    m: IAutoMovieMotionHumanAuditTangleModel.IModel,
    i: number,
    j: number,
  ): Float64Array {
    return m.baseline[i * m.parts.length + j]!;
  }

  /*
   * How deep each probe of segment `i` lies in segment `j` beyond its own
   * reference depth there (`reference`).
   * Parameter m: The body's model.
   * Parameter i: The segment whose probes are read.
   * Parameter j: The segment they are read in.
   * Returns: The reader, at segment `i`'s placement and segment `j`'s depth
   * reader of the same pose (`prepareMotionHumanAuditDepths` of the part's
   * shapes), of metres per probe; zero or less where it lies no deeper. An
   * array of the probes' length receives each probe's room in `j`, for a caller
   * that certifies how long the pair stays clear; not filled when absent.
   */
  export function prepareBeyond(
    m: IAutoMovieMotionHumanAuditTangleModel.IModel,
    i: number,
    j: number,
  ): (
    placed: IAutoMovieMotionHumanColliders.IPlaced,
    target: Target,
    room?: Float64Array,
  ) => Float64Array {
    const { probes }: IAutoMovieMotionHumanAuditTangleModel.IPart = m.parts[i]!;
    const baseline: Float64Array = reference(m, i, j);
    return (
      placed: IAutoMovieMotionHumanColliders.IPlaced,
      target: Target,
      room?: Float64Array,
    ): Float64Array => {
      const depths: Float64Array = target(probes, placed, room);
      for (let k: number = 0; k < depths.length; k++)
        depths[k] = depths[k]! - baseline[k]!;
      return depths;
    };
  }

  /*
   * The deepest any probe of segment `i` lies in segment `j` beyond its own
   * reference depth there.
   * Parameter m: The body's model.
   * Parameter i: The segment whose probes are read.
   * Parameter j: The segment they are read in.
   * Returns: The reader, as `prepareBeyond` reads: metres; zero when no probe
   * lies deeper.
   */
  export function prepareExcess(
    m: IAutoMovieMotionHumanAuditTangleModel.IModel,
    i: number,
    j: number,
  ): (
    placed: IAutoMovieMotionHumanColliders.IPlaced,
    target: Target,
  ) => number {
    const beyond: (
      placed: IAutoMovieMotionHumanColliders.IPlaced,
      target: Target,
    ) => Float64Array = prepareBeyond(m, i, j);
    return (
      placed: IAutoMovieMotionHumanColliders.IPlaced,
      target: Target,
    ): number => {
      let worst: number = 0;
      for (const depth of beyond(placed, target))
        worst = Math.max(worst, depth);
      return worst;
    };
  }

  /*
   * A segment's depth reader at one placement of it.
   */
  export type Target = ReturnType<
    ReturnType<typeof prepareMotionHumanAuditDepths>
  >;
}

/*
 * Every ordered pair's reference depths, at `i * parts.length + j`: each probe
 * of segment `i` at the deeper of its depths in segment `j` in the two
 * reference postures. Two surfaces that already overlap in a reference posture
 * slide along each other as the body moves, so another corner comes to lie
 * where the first one lay; the pair's deepest reference depth is what every
 * corner of the segment may keep. Where that depth is more than the skin gives,
 * the two colliders occupy one volume by their build and their corners say
 * nothing of the motion. A point of the bone's axis keeps its own.
 * Parameter parts: The segments.
 * Parameter rest: The segments placed in the rest T-pose.
 * Parameter stance: The segments placed in the quiet stance.
 * Returns: Metres per probe of each pair's first segment.
 */
function baselines(
  parts: readonly IAutoMovieMotionHumanAuditTangleModel.IPart[],
  rest: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  stance: readonly IAutoMovieMotionHumanColliders.IPlaced[],
): Float64Array[] {
  const out: Float64Array[] = new Array(parts.length * parts.length);
  for (let j: number = 0; j < parts.length; j++) {
    const target: ReturnType<typeof prepareMotionHumanAuditDepths> =
      prepareMotionHumanAuditDepths(parts[j]!.shapes);
    const atRest: AutoMovieMotionHumanAuditTangleModel.Target = target(
      rest[j]!,
    );
    const standing: AutoMovieMotionHumanAuditTangleModel.Target = target(
      stance[j]!,
    );
    for (let i: number = 0; i < parts.length; i++) {
      const probes: IAutoMovieVector3[] = parts[i]!.probes;
      const baseline: Float64Array = atRest(probes, rest[i]!);
      const still: Float64Array = standing(probes, stance[i]!);
      for (let k: number = 0; k < baseline.length; k++)
        baseline[k] = Math.max(baseline[k]!, still[k]!);
      const surface: number = parts[i]!.surface;
      let shared: number = 0;
      for (let k: number = 0; k < surface; k++)
        shared = Math.max(shared, baseline[k]!);
      for (let k: number = 0; k < surface; k++)
        baseline[k] =
          shared > AutoMovieEngineFilmTolerance.SELF ? Infinity : shared;
      out[i * parts.length + j] = baseline;
    }
  }
  return out;
}

/*
 * The fingers' part of a bone name.
 */
const DIGIT: RegExp = /(Thumb|Index|Middle|Ring|Little)/u;

/*
 * The identity pose: a segment's own frame.
 */
const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
