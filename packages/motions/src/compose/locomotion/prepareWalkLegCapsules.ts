import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanAuditTangleModel } from "../../audit/internal/AutoMovieMotionHumanAuditTangleModel";
import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";
import type { IWalkLegCapsulesPrepared } from "./IWalkLegCapsulesPrepared";
import type { IWalkLegCapsulesSegment } from "./IWalkLegCapsulesSegment";
import type { IWalkLegCapsulesCapsule } from "./IWalkLegCapsulesCapsule";
import type { IWalkLegCapsulesPair } from "./IWalkLegCapsulesPair";
import { WALK_LEG_CAPSULES_SEED } from "./WALK_LEG_CAPSULES_SEED";
import { WALK_LEG_CAPSULES_POWER_STEPS } from "./WALK_LEG_CAPSULES_POWER_STEPS";
import { WALK_LEG_CAPSULES_DEGENERATE } from "./WALK_LEG_CAPSULES_DEGENERATE";
import type { IWalkLegCapsulesReadable } from "./IWalkLegCapsulesReadable";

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
