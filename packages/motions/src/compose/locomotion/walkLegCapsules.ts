import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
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
   * The body the geometry belongs to.
   */
  body: IAutoMovieMotionHumanBody;

  /*
   * The tangle audit's model of the body
   * (`IAutoMovieMotionHumanBody.tangle`).
   */
  model: IAutoMovieMotionHumanAuditTangleModel.IModel;

  /*
   * Each leg segment's bounding capsule at rest (`ICapsule`).
   */
  capsules: readonly (IWalkLegCapsulesCapsule | undefined)[];

  /*
   * Each segment's index among the audit model's parts.
   */
  indices: readonly (number | undefined)[];

  /*
   * The probes of segment `i` the audit reads in segment `j` (`IReadable`),
   * read once per ordered pair.
   */
  readable: (i: number, j: number) => IWalkLegCapsulesReadable;

  /*
   * Each side's toes joint less its foot joint at rest, metres.
   */
  toes: Record<AutoMovieHumanSide, IAutoMovieVector3>;

  /*
   * A side's collider placement reader for its four leg bones
   * (`prepareHumanCollidersPlaced`), prepared when a reading first places
   * that side.
   */
  placements: (
    side: AutoMovieHumanSide,
  ) => (bones: IAutoMovieResolvedBones) => IHumanColliderPlacementPlaced[];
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
 * Each side's leg bones by their name without the side.
 */
export const WALK_LEG_CAPSULES_NAMES: Readonly<
  Record<AutoMovieHumanSide, Record<string, AutoMovieHumanoidBone>>
> = {
  left: {
    UpperLeg: "leftUpperLeg",
    LowerLeg: "leftLowerLeg",
    Foot: "leftFoot",
    Toes: "leftToes",
  },
  right: {
    UpperLeg: "rightUpperLeg",
    LowerLeg: "rightLowerLeg",
    Foot: "rightFoot",
    Toes: "rightToes",
  },
};

/*
 * A leg's bones.
 */
export const WALK_LEG_CAPSULES_LEG: RegExp =
  /^(left|right)(UpperLeg|LowerLeg|Foot|Toes)$/u;

/*
 * The child joint whose line a thigh's or a shank's capsule lies on.
 */
export const WALK_LEG_CAPSULES_CHILD: Readonly<Record<string, string>> = {
  UpperLeg: "LowerLeg",
  LowerLeg: "Foot",
};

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
 * Returns: The capsules, indices, readable-pair reader, toes offsets and
 * placement-reader source.
 */
export function prepareWalkLegCapsules(
  body: IAutoMovieMotionHumanBody,
): IWalkLegCapsulesPrepared {
  const model: IAutoMovieMotionHumanAuditTangleModel.IModel = body.tangle;
  const indices: (number | undefined)[] = [];
  model.parts.forEach(
    (part: IAutoMovieMotionHumanAuditTangleModel.IPart, i: number): void => {
      indices[AutoMovieEngineBoneIndex[part.bone]] = i;
    },
  );
  // Each pair of a left and a right leg part, read both ways.
  const pairs: IWalkLegCapsulesReadable[][] = model.parts.map(() => []);
  for (const left of Object.values(WALK_LEG_CAPSULES_NAMES.left))
    for (const right of Object.values(WALK_LEG_CAPSULES_NAMES.right)) {
      const i: number | undefined = indices[AutoMovieEngineBoneIndex[left]];
      const j: number | undefined = indices[AutoMovieEngineBoneIndex[right]];
      if (i === undefined || j === undefined) continue;
      pairs[i]![j] = readable(model, i, j);
      pairs[j]![i] = readable(model, j, i);
    }
  function offset(side: AutoMovieHumanSide): IAutoMovieVector3 {
    return AutoMovieEngineVector3.subtract(
      body.rest[AutoMovieEngineBoneIndex[`${side}Toes`]]!,
      body.rest[AutoMovieEngineBoneIndex[`${side}Foot`]]!,
    );
  }
  const placed: Record<
    AutoMovieHumanSide,
    (bones: IAutoMovieResolvedBones) => IHumanColliderPlacementPlaced[]
  > = {
    left: prepareHumanCollidersPlaced(
      body,
      Object.values(WALK_LEG_CAPSULES_NAMES.left),
    ),
    right: prepareHumanCollidersPlaced(
      body,
      Object.values(WALK_LEG_CAPSULES_NAMES.right),
    ),
  };
  return {
    body,
    model,
    capsules: capsules(body, model),
    indices,
    readable: (i: number, j: number): IWalkLegCapsulesReadable => pairs[i]![j]!,
    toes: { left: offset("left"), right: offset("right") },
    placements: (
      side: AutoMovieHumanSide,
    ): ((bones: IAutoMovieResolvedBones) => IHumanColliderPlacementPlaced[]) =>
      placed[side],
  };
}

/*
 * The leg's requested posed bones, world frame; omitted demand reads all
 * four.
 * Parameter prepared: The body's leg-collider preparation, for the foot-to-toes
 * rest offset.
 * Parameter leg: The posed hip, knee, ankle and segment rotations.
 * Parameter requested: Optional canonical bone demand: a reading requests only
 * the segments that may meet the other leg.
 * Returns: Fresh resolved-bone records in thigh/shank/foot/toes order,
 * restricted only by explicit demand.
 */
export function walkLegCapsulesBones(
  prepared: IWalkLegCapsulesPrepared,
  leg: IAutoMovieMotionHumanWalkLegClearance.ILeg,
  requested?: readonly AutoMovieHumanoidBone[],
): IAutoMovieResolvedBones {
  const names: Record<string, AutoMovieHumanoidBone> =
    WALK_LEG_CAPSULES_NAMES[leg.side];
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
  const out: (IAutoMovieResolvedBone | undefined)[] = [];
  for (const [bone, position, rotation] of [
    [names.UpperLeg!, leg.hip, leg.thigh],
    [names.LowerLeg!, leg.knee, leg.shank],
    [names.Foot!, leg.ankle, leg.rotation],
  ] as const)
    if (requested === undefined || requested.includes(bone))
      out[AutoMovieEngineBoneIndex[bone]] = resolved(bone, position, rotation);
  if (requested === undefined || requested.includes(names.Toes!))
    out[AutoMovieEngineBoneIndex[names.Toes!]] = resolved(
      names.Toes!,
      walkLegCapsulesToes(prepared, leg),
      leg.rotation,
    );
  return out;
}

/*
 * Place the flat toes joint from the posed ankle and foot rotation.
 * Parameter prepared: The body's leg-collider preparation, for the rest offset.
 * Parameter leg: The posed foot and ankle, world frame.
 * Returns: A fresh world-metre toes origin, the toes flat with the foot.
 */
export function walkLegCapsulesToes(
  prepared: IWalkLegCapsulesPrepared,
  leg: IAutoMovieMotionHumanWalkLegClearance.ILeg,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    leg.ankle,
    AutoMovieEngineQuaternion.rotateVector(
      leg.rotation,
      prepared.toes[leg.side],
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
 * Each leg segment's bounding capsule at rest: a thigh's or a shank's about
 * its bone's line, as far along it as any of its probes (corners and points
 * of the bone's axis) projects, so the leg carries it however the knee bends;
 * a foot's or the toes' about the principal direction of its probes through
 * their mean (the principal-axis bounding capsule, Eberly 2008, Fitting 3D
 * Data with a Cylinder), carried rigidly with the foot. Each radius is the
 * farthest any probe lies from its axis, so the capsule bounds the probes
 * whichever axis the power iteration settles on. The canonical rig rests
 * unrotated, so a bone's frame at rest is its joint.
 */
function capsules(
  body: IAutoMovieMotionHumanBody,
  m: IAutoMovieMotionHumanAuditTangleModel.IModel,
): (IWalkLegCapsulesCapsule | undefined)[] {
  const out: (IWalkLegCapsulesCapsule | undefined)[] = [];
  m.parts.forEach(
    (part: IAutoMovieMotionHumanAuditTangleModel.IPart, i: number): void => {
      const matched: RegExpExecArray | null = WALK_LEG_CAPSULES_LEG.exec(
        part.bone,
      );
      if (matched === null) return;
      const joint: IAutoMovieVector3 =
        body.rest[AutoMovieEngineBoneIndex[part.bone]]!;
      const pose: IAutoMovieRigidTransform = m.rest[i]!.pose;
      const points: IAutoMovieVector3[] = part.probes.map(
        (probe: IAutoMovieVector3): IAutoMovieVector3 =>
          AutoMovieEngineVector3.subtract(
            AutoMovieEngineVector3.add(
              pose.position,
              AutoMovieEngineQuaternion.rotateVector(pose.rotation, probe),
            ),
            joint,
          ),
      );
      const child: string | undefined = WALK_LEG_CAPSULES_CHILD[matched[2]!];
      let origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      let axis: IAutoMovieVector3;
      if (child !== undefined)
        axis = AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.subtract(
            body.rest[
              AutoMovieEngineBoneIndex[
                `${matched[1]}${child}` as AutoMovieHumanoidBone
              ]
            ]!,
            joint,
          ),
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
      out[AutoMovieEngineBoneIndex[part.bone]] = {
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
    },
  );
  return out;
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
  function clamp(v: number): number {
    return Math.min(1, Math.max(0, v));
  }
  let s: number;
  let t: number;
  if (a <= WALK_LEG_CAPSULES_DEGENERATE && e <= WALK_LEG_CAPSULES_DEGENERATE) {
    s = 0;
    t = 0;
  } else if (a <= WALK_LEG_CAPSULES_DEGENERATE) {
    s = 0;
    t = clamp(f / e);
  } else {
    const c: number = AutoMovieEngineVector3.dot(d1, r);
    if (e <= WALK_LEG_CAPSULES_DEGENERATE) {
      t = 0;
      s = clamp(-c / a);
    } else {
      const b: number = AutoMovieEngineVector3.dot(d1, d2);
      const denom: number = a * e - b * b;
      s =
        denom > WALK_LEG_CAPSULES_DEGENERATE
          ? clamp((b * f - c * e) / denom)
          : 0;
      t = (b * s + f) / e;
      if (t < 0) {
        t = 0;
        s = clamp(-c / a);
      } else if (t > 1) {
        t = 1;
        s = clamp((b - c) / a);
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
