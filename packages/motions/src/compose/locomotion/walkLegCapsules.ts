import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWalkLegClearance,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuditTangleModel } from "../../audit/internal/AutoMovieMotionHumanAuditTangleModel";
import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";
import type { IHumanColliderPlacementPlaced } from "../../posture/internal/IHumanColliderPlacementPlaced";

/*
 * The legs' geometry the clearance reads (`walkLegClearance`): one body's
 * leg-collider preparation (each segment's bounding capsule at rest, the tangle
 * model's indices and readable probes, the toes' rest offsets and the collider
 * placement readers), a leg's bones as posed, and the least distance between
 * two segments.
 */

/*
 * One body's leg-collider geometry, prepared by the owner of a clearance
 * search (`prepare`).
 */
export interface IWalkLegCapsulesPrepared {
  /*
   * The tangle audit's model of the body
   * (`IAutoMovieMotionHumanBody.tangle`).
   */
  model: IAutoMovieMotionHumanAuditTangleModel.IModel;

  /*
   * Each leg segment's bounding capsule at rest (`ICapsule`), by its bone's
   * index.
   */
  capsules: readonly (IWalkLegCapsulesCapsule | undefined)[];

  /*
   * The left leg's segments and placement.
   */
  left: IWalkLegCapsulesLeg;

  /*
   * The right leg's segments and placement.
   */
  right: IWalkLegCapsulesLeg;

  /*
   * The probes the audit reads between a left and a right segment, by their
   * places in the legs' segments; none where the audit has no such part.
   */
  pairs: readonly (readonly IWalkLegCapsulesPair[])[];
}

/*
 * One leg's segments, in thigh, shank, foot, toes order.
 */
export interface IWalkLegCapsulesLeg {
  /*
   * The segments.
   */
  segments: readonly IWalkLegCapsulesSegment[];

  /*
   * The toes joint less the foot joint at rest, metres.
   */
  toes: IAutoMovieVector3;
}

/*
 * One leg segment.
 */
export interface IWalkLegCapsulesSegment {
  /*
   * Its bone.
   */
  bone: AutoMovieHumanoidBone;

  /*
   * Its bone's index among the resolved bones.
   */
  index: number;

  /*
   * Its index among the audit model's parts.
   */
  part: number | undefined;

  /*
   * Its bounding capsule at rest.
   */
  capsule: IWalkLegCapsulesCapsule | undefined;

  /*
   * Its colliders' placement on the posed bones
   * (`prepareHumanCollidersPlaced`).
   */
  placed: (bones: IAutoMovieResolvedBones) => IHumanColliderPlacementPlaced[];
}

/*
 * The probes the audit reads between a left and a right segment.
 */
export interface IWalkLegCapsulesPair {
  /*
   * The left segment's probes the audit reads in the right one.
   */
  left: IWalkLegCapsulesReadable | undefined;

  /*
   * The right segment's probes the audit reads in the left one.
   */
  right: IWalkLegCapsulesReadable | undefined;
}

/*
 * A segment's bounding capsule (`prepare`).
 */
export interface IWalkLegCapsulesCapsule {
  /*
   * Whether its axis lies on its bone's line, a thigh's or a shank's, which
   * carries it as the leg bends; otherwise it is carried rigidly with the
   * foot.
   */
  line: boolean;

  /*
   * On a bone's line, where its axis begins, metres along the line from the
   * joint toward the child joint.
   */
  lo: number;

  /*
   * On a bone's line, where its axis ends.
   */
  hi: number;

  /*
   * Carried with the foot, one end of its axis, metres from the bone's joint
   * in the rest frame.
   */
  from: IAutoMovieVector3;

  /*
   * Carried with the foot, the other end.
   */
  to: IAutoMovieVector3;

  /*
   * Its radius, metres.
   */
  radius: number;
}

/*
 * The probes of one segment the audit reads in another
 * (`IPrepared.readable`).
 */
export interface IWalkLegCapsulesReadable {
  /*
   * The probes, in the first segment's frame.
   */
  probes: IAutoMovieVector3[];

  /*
   * Their reference depths, metres.
   */
  references: number[];

  /*
   * Whether any is a corner of the first segment's shapes rather than a point
   * of its bone's axis.
   */
  surface: boolean;
}

/*
 * The identity frame a shape's distance is read in.
 */
export const WALK_LEG_CAPSULES_IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/*
 * A leg's bones in thigh, shank, foot, toes order, a thigh's or a shank's with
 * the child joint whose line its capsule lies on.
 */
interface IBones {
  bone: AutoMovieHumanoidBone;
  index: number;
  child: number | undefined;
}

const LEFT: readonly IBones[] = [
  {
    bone: "leftUpperLeg",
    index: AutoMovieEngineBoneIndex.leftUpperLeg,
    child: AutoMovieEngineBoneIndex.leftLowerLeg,
  },
  {
    bone: "leftLowerLeg",
    index: AutoMovieEngineBoneIndex.leftLowerLeg,
    child: AutoMovieEngineBoneIndex.leftFoot,
  },
  {
    bone: "leftFoot",
    index: AutoMovieEngineBoneIndex.leftFoot,
    child: undefined,
  },
  {
    bone: "leftToes",
    index: AutoMovieEngineBoneIndex.leftToes,
    child: undefined,
  },
];

const RIGHT: readonly IBones[] = [
  {
    bone: "rightUpperLeg",
    index: AutoMovieEngineBoneIndex.rightUpperLeg,
    child: AutoMovieEngineBoneIndex.rightLowerLeg,
  },
  {
    bone: "rightLowerLeg",
    index: AutoMovieEngineBoneIndex.rightLowerLeg,
    child: AutoMovieEngineBoneIndex.rightFoot,
  },
  {
    bone: "rightFoot",
    index: AutoMovieEngineBoneIndex.rightFoot,
    child: undefined,
  },
  {
    bone: "rightToes",
    index: AutoMovieEngineBoneIndex.rightToes,
    child: undefined,
  },
];

/*
 * The power iteration's start: a unit vector off every coordinate axis and
 * plane, so no principal direction of a foot's probes is orthogonal to it by
 * the rig's own alignment (0.6² + 0.48² + 0.64² = 1).
 */
export const WALK_LEG_CAPSULES_SEED: IAutoMovieVector3 = {
  x: 0.6,
  y: 0.48,
  z: 0.64,
};

/*
 * Power-iteration steps for a foot's principal axis: a cap, not a tolerance,
 * since the capsule's radius is measured about whichever axis it ends on and
 * so bounds the probes either way; fifty steps shrink the off-axis share by
 * the eigenvalue ratio to the fiftieth power.
 */
export const WALK_LEG_CAPSULES_POWER_STEPS: number = 50;

/*
 * A squared length or a length below which a segment or a scatter is
 * degenerate, square metres or metres: 1e-12, the square of a micrometre, so
 * only endpoints that coincide within a micrometre take the degenerate branch
 * (the EPSILON of Ericson 2005, 5.1.9).
 */
export const WALK_LEG_CAPSULES_DEGENERATE: number = 1e-12;

/*
 * Prepare one body's leg-collider geometry for a clearance search.
 * Parameter body: The body, whose rest joints and profile stay fixed while the
 * preparation is used.
 * Returns: The capsules, the two legs' segments and the readable pairs.
 */
export function prepareWalkLegCapsules(
  body: IAutoMovieMotionHumanBody,
): IWalkLegCapsulesPrepared {
  const model: IAutoMovieMotionHumanAuditTangleModel.IModel = body.tangle;
  const left: readonly IWalkLegCapsulesSegment[] = LEFT.map(
    (bones: IBones): IWalkLegCapsulesSegment => segment(body, model, bones),
  );
  const right: readonly IWalkLegCapsulesSegment[] = RIGHT.map(
    (bones: IBones): IWalkLegCapsulesSegment => segment(body, model, bones),
  );
  const capsules: (IWalkLegCapsulesCapsule | undefined)[] = [];
  for (const { index, capsule } of [...left, ...right])
    if (capsule !== undefined) capsules[index] = capsule;
  return {
    model,
    capsules,
    left: {
      segments: left,
      toes: AutoMovieEngineVector3.subtract(
        body.rest[AutoMovieEngineBoneIndex.leftToes]!,
        body.rest[AutoMovieEngineBoneIndex.leftFoot]!,
      ),
    },
    right: {
      segments: right,
      toes: AutoMovieEngineVector3.subtract(
        body.rest[AutoMovieEngineBoneIndex.rightToes]!,
        body.rest[AutoMovieEngineBoneIndex.rightFoot]!,
      ),
    },
    // Each pair of a left and a right leg part, read both ways.
    pairs: left.map(
      ({ part: i }: IWalkLegCapsulesSegment): IWalkLegCapsulesPair[] =>
        right.map(
          ({ part: j }: IWalkLegCapsulesSegment): IWalkLegCapsulesPair =>
            i === undefined || j === undefined
              ? { left: undefined, right: undefined }
              : { left: readable(model, i, j), right: readable(model, j, i) },
        ),
    ),
  };
}

/*
 * One leg segment, its bone resolved once among the audit model's parts.
 */
function segment(
  body: IAutoMovieMotionHumanBody,
  model: IAutoMovieMotionHumanAuditTangleModel.IModel,
  bones: IBones,
): IWalkLegCapsulesSegment {
  const last: number = model.parts.reduce(
    (
      found: number,
      part: IAutoMovieMotionHumanAuditTangleModel.IPart,
      i: number,
    ): number => (part.bone === bones.bone ? i : found),
    -1,
  );
  return {
    bone: bones.bone,
    index: bones.index,
    part: last < 0 ? undefined : last,
    capsule: last < 0 ? undefined : capsuleOf(body, model, bones, last),
    placed: prepareHumanCollidersPlaced(body, [bones.bone]),
  };
}

/*
 * The leg's requested posed bones, world frame.
 * Parameter prepared: The body's leg-collider preparation, for the foot-to-toes
 * rest offset.
 * Returns: Fresh resolved-bone records in thigh/shank/foot/toes order, of the
 * segments requested, by the posed hip, knee, ankle and segment rotations: a
 * reading requests only the segments that may meet the other leg.
 */
export function prepareWalkLegCapsulesBones(
  prepared: IWalkLegCapsulesPrepared,
): (
  leg: IAutoMovieMotionHumanWalkLegClearance.ILeg,
  requested: IWalkLegCapsulesRequested,
) => IAutoMovieResolvedBones {
  const toesOf: ReturnType<typeof prepareWalkLegCapsulesToes> =
    prepareWalkLegCapsulesToes(prepared);
  return (leg, requested) => {
    const [thigh, shank, foot, toes] = (
      leg.side === "left" ? prepared.left : prepared.right
    ).segments;
    const out: (IAutoMovieResolvedBone | undefined)[] = [];
    if (requested.thigh)
      out[thigh!.index] = resolved(thigh!.bone, leg.hip, leg.thigh);
    if (requested.shank)
      out[shank!.index] = resolved(shank!.bone, leg.knee, leg.shank);
    if (requested.foot)
      out[foot!.index] = resolved(foot!.bone, leg.ankle, leg.rotation);
    if (requested.toes)
      out[toes!.index] = resolved(toes!.bone, toesOf(leg), leg.rotation);
    return out;
  };
}

/*
 * The segments of a leg a reading requests.
 */
export interface IWalkLegCapsulesRequested {
  thigh: boolean;
  shank: boolean;
  foot: boolean;
  toes: boolean;
}

/*
 * A posed bone's record.
 */
function resolved(
  bone: AutoMovieHumanoidBone,
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): IAutoMovieResolvedBone {
  return {
    bone,
    localRotation: rotation,
    worldPosition: position,
    worldRotation: rotation,
  };
}

/*
 * Place the flat toes joint from the posed ankle and foot rotation.
 * Parameter prepared: The body's leg-collider preparation, for the rest offset.
 * Returns: A fresh world-metre toes origin, the toes flat with the foot, by the
 * posed foot and ankle, world frame.
 */
export function prepareWalkLegCapsulesToes(
  prepared: IWalkLegCapsulesPrepared,
): (leg: IAutoMovieMotionHumanWalkLegClearance.ILeg) => IAutoMovieVector3 {
  const left: IAutoMovieVector3 = prepared.left.toes;
  const right: IAutoMovieVector3 = prepared.right.toes;
  return (leg) =>
    AutoMovieEngineVector3.add(
      leg.ankle,
      AutoMovieEngineQuaternion.rotateVector(
        leg.rotation,
        leg.side === "left" ? left : right,
      ),
    );
}

/*
 * Prepare one capsule axis for its segment-distance tests (Ericson 2005,
 * Real-Time Collision Detection, 5.1.9).
 * Parameter from: The axis's first endpoint, world metres.
 * Parameter to: The axis's second endpoint, world metres.
 * Returns: The least distance, metres, from this axis to another segment
 * given by its endpoints.
 */
export function prepareWalkLegCapsulesApart(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): (otherFrom: IAutoMovieVector3, otherTo: IAutoMovieVector3) => number {
  const direction: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    to,
    from,
  );
  const squared: number = AutoMovieEngineVector3.dot(direction, direction);
  return (otherFrom: IAutoMovieVector3, otherTo: IAutoMovieVector3): number =>
    apartFrom(from, direction, squared, otherFrom, otherTo);
}

/*
 * A leg segment's bounding capsule at rest: a thigh's or a shank's about
 * its bone's line, as far along it as any of its probes (corners and points
 * of the bone's axis) projects, so the leg carries it however the knee bends;
 * a foot's or the toes' about the principal direction of its probes through
 * their mean (the principal-axis bounding capsule, Eberly 2008, Fitting 3D
 * Data with a Cylinder), carried rigidly with the foot. Each radius is the
 * farthest any probe lies from its axis, so the capsule bounds the probes
 * whichever axis the power iteration settles on. The canonical rig rests
 * unrotated, so a bone's frame at rest is its joint.
 */
function capsuleOf(
  body: IAutoMovieMotionHumanBody,
  m: IAutoMovieMotionHumanAuditTangleModel.IModel,
  { index, child }: IBones,
  i: number,
): IWalkLegCapsulesCapsule {
      const joint: IAutoMovieVector3 = body.rest[index]!;
      const pose: IAutoMovieRigidTransform = m.rest[i]!.pose;
      const points: IAutoMovieVector3[] = m.parts[i]!.probes.map(
        (probe: IAutoMovieVector3): IAutoMovieVector3 =>
          AutoMovieEngineVector3.subtract(
            AutoMovieEngineVector3.add(
              pose.position,
              AutoMovieEngineQuaternion.rotateVector(pose.rotation, probe),
            ),
            joint,
          ),
      );
      let origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      let axis: IAutoMovieVector3;
      if (child !== undefined)
        axis = AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.subtract(body.rest[child]!, joint),
        );
      else {
        for (const p of points)
          origin = AutoMovieEngineVector3.add(
            origin,
            AutoMovieEngineVector3.scale(p, 1 / points.length),
          );

        // The principal direction by power iteration on the scatter.
        const centred: IAutoMovieVector3[] = points.map(
          (p: IAutoMovieVector3): IAutoMovieVector3 =>
            AutoMovieEngineVector3.subtract(p, origin),
        );
        function scatter(v: IAutoMovieVector3): IAutoMovieVector3 {
          let x: number = 0;
          let y: number = 0;
          let z: number = 0;
          for (const d of centred) {
            const weight: number = AutoMovieEngineVector3.dot(d, v);
            x += d.x * weight;
            y += d.y * weight;
            z += d.z * weight;
          }
          return { x, y, z };
        }
        axis = WALK_LEG_CAPSULES_SEED;
        for (let k: number = 0; k < WALK_LEG_CAPSULES_POWER_STEPS; k++) {
          const next: IAutoMovieVector3 = scatter(axis);
          if (
            AutoMovieEngineVector3.length(next) < WALK_LEG_CAPSULES_DEGENERATE
          )
            break;
          axis = AutoMovieEngineVector3.normalize(next);
        }
      }
      let lo: number = Infinity;
      let hi: number = -Infinity;
      let radius: number = 0;
      for (const p of points) {
        const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(p, origin);
        const s: number = AutoMovieEngineVector3.dot(d, axis);
        lo = Math.min(lo, s);
        hi = Math.max(hi, s);
        radius = Math.max(
          radius,
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(
              d,
              AutoMovieEngineVector3.scale(axis, s),
            ),
          ),
        );
      }
      return {
        line: child !== undefined,
        lo,
        hi,
        from: AutoMovieEngineVector3.add(
          origin,
          AutoMovieEngineVector3.scale(axis, lo),
        ),
        to: AutoMovieEngineVector3.add(
          origin,
          AutoMovieEngineVector3.scale(axis, hi),
        ),
        radius,
      };
}

/*
 * The probes of segment `i` the audit reads in segment `j`: those with a
 * bounded reference depth, and their reference depths.
 */
function readable(
  m: IAutoMovieMotionHumanAuditTangleModel.IModel,
  i: number,
  j: number,
): IWalkLegCapsulesReadable {
  const reference: Float64Array =
    AutoMovieMotionHumanAuditTangleModel.reference(m, i, j);
  const out: IWalkLegCapsulesReadable = {
    probes: [],
    references: [],
    surface: false,
  };
  m.parts[i]!.probes.forEach((probe: IAutoMovieVector3, k: number): void => {
    const depth: number = reference[k]!;
    if (depth === Infinity) return;
    out.probes.push(probe);
    out.references.push(depth);
    if (k < m.parts[i]!.surface) out.surface = true;
  });
  return out;
}

/*
 * Ericson's pair-dependent closest-points rule with the first axis supplied.
 */
function apartFrom(
  p1: IAutoMovieVector3,
  d1: IAutoMovieVector3,
  a: number,
  p2: IAutoMovieVector3,
  q2: IAutoMovieVector3,
): number {
  const d2: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(q2, p2);
  const r: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(p1, p2);
  const e: number = AutoMovieEngineVector3.dot(d2, d2);
  const f: number = AutoMovieEngineVector3.dot(d2, r);
  let s: number;
  let t: number;
  if (a <= WALK_LEG_CAPSULES_DEGENERATE && e <= WALK_LEG_CAPSULES_DEGENERATE) {
    s = 0;
    t = 0;
  } else if (a <= WALK_LEG_CAPSULES_DEGENERATE) {
    s = 0;
    t = Math.min(1, Math.max(0, f / e));
  } else {
    const c: number = AutoMovieEngineVector3.dot(d1, r);
    if (e <= WALK_LEG_CAPSULES_DEGENERATE) {
      t = 0;
      s = Math.min(1, Math.max(0, -c / a));
    } else {
      const b: number = AutoMovieEngineVector3.dot(d1, d2);
      const denom: number = a * e - b * b;
      s =
        denom > WALK_LEG_CAPSULES_DEGENERATE
          ? Math.min(1, Math.max(0, (b * f - c * e) / denom))
          : 0;
      t = (b * s + f) / e;
      if (t < 0) {
        t = 0;
        s = Math.min(1, Math.max(0, -c / a));
      } else if (t > 1) {
        t = 1;
        s = Math.min(1, Math.max(0, (b - c) / a));
      }
    }
  }
  return AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.add(p1, AutoMovieEngineVector3.scale(d1, s)),
      AutoMovieEngineVector3.add(p2, AutoMovieEngineVector3.scale(d2, t)),
    ),
  );
}
