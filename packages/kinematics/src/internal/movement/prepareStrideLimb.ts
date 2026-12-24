import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryUnitStepOperations as Unit,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieEffector,
  IAutoMovieEntity,
  IAutoMovieMotionCycle,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareLimbIK } from "../limb-ik/prepareLimbIK";
import type { IStrideClock } from "./IStrideClock";
import { prepareClinicalLimb } from "./prepareClinicalLimb";
import { routeIndex } from "./routeIndex";
import { sampleRoute } from "./sampleRoute";
import { stanceStation } from "./stanceStation";

// Cheetah-Software c71c5a13, convexMPC/ConvexMPCLocomotion.cpp:253-286
// (steady forward velocity, centred stance), Gait.cpp:39-98, and
// common/src/Controllers/FootSwingTrajectory.cpp:17-36. As in TOWR
// d6c6787a nodes_variables_phase_based.cc:234-249, both stance ends
// share a world point and have zero foot velocity.
export function prepareStrideLimb(
  rig: IAutoMovieEntity.IPrepared,
  rest: IAutoMovieEntity.IPosed,
  effector: IAutoMovieEffector,
  clock: IStrideClock,
  foot: IAutoMovieMotionCycle.IFootfall,
  speed: number | undefined,
  height: number,
  fold: number,
  follow: number,
  figure?: (
    time: number,
    id: string,
    tip: IAutoMovieVector3,
    fold: number,
  ) => { tip: IAutoMovieVector3; fold: number },
  changes?: readonly {
    start: number;
    duration: number;
    height: number;
    fold: number;
  }[],
) {
  const { chain, swingFold, id } = effector;
  if (
    chain.length < 2 ||
    chain.length > 5 ||
    chain.at(-1) !== effector.link ||
    height < 0 ||
    fold < 0 ||
    follow < 0 ||
    follow > 1
  )
    return null;
  const joints = chain.map(
    (link) => rig.entity.rig.bones.find((row) => row.bone === link)?.joint,
  );
  if (
    joints.some(
      (joint) =>
        joint?.type !== "spherical" || joint.locked?.includes("flexion"),
    )
  )
    return null;
  const offset: number = chain.length === 5 ? 1 : 0;
  const upper: string = chain[offset]!;
  const middle: string = chain[offset + 1]!;
  const top = rest.links[upper]!;
  const knee = rest.links[middle]!;
  const sole = rest.effectors[id]!.position;
  const first = V.subtract(knee.position, top.position);
  const lower = V.subtract(sole, knee.position);
  const clinical = prepareClinicalLimb(rig.entity, rest, effector);
  const bind = clinical ? undefined : prepareLimbIK(first, lower);
  if (bind && !bind.success) return null;
  // A clinical chain can straighten its distal joints. The knee-to-sole
  // chord at rest would force a spurious trunk drop on the other limbs.
  const reach = clinical
    ? chain.reduce(
        (sum, link, i) =>
          sum +
          V.distance(
            rest.links[link]!.position,
            i + 1 < chain.length ? rest.links[chain[i + 1]!]!.position : sole,
          ),
        0,
      )
    : undefined;
  const pole = { x: 0, y: 0, z: Math.sign(V.cross(first, lower).x) };
  if (!clinical && V.length(pole) <= 0) return null;
  const foldIndex: number = chain.length - 2;
  const joint = joints[foldIndex];
  if (
    fold &&
    (!swingFold ||
      chain.length < 4 ||
      swingFold.link !== chain[foldIndex] ||
      joint?.type !== "spherical")
  )
    return null;
  const hinge = rest.links[chain[foldIndex]!]!;
  const distal = V.subtract(sole, hinge.position);
  const proximal = V.subtract(hinge.position, knee.position);
  const flex =
    joint?.type === "spherical"
      ? Q.prepareAxisAngle(joint.axes.flexion)
      : undefined;
  const range =
    joint?.type === "spherical" && joint.limit.type === "clinical"
      ? joint.limit.constraint.flexion
      : undefined;
  const peak: number = fold * (swingFold?.direction ?? 1);
  if (range && (peak < range.min || peak > range.max)) return null;
  const parent = rest.links[chain[0]!]!;
  // A free two-bar solve has a spherical reach centred on its attachment.
  const station = clinical
    ? stanceStation(parent.position.z, top.position.z, sole.z)
    : parent.position.z;
  const arm = V.subtract(top.position, parent.position);
  const phase: number = clock.start + foot.touchdown * clock.period;
  const duration: number = foot.duty * clock.period;
  // Place the foot at each stance midpoint once. A constant straight
  // has the same solution in local coordinates without a footprint table.
  const anchors =
    speed === undefined
      ? Array.from({ length: clock.strides.length + 3 }, (_, i) => {
          const row = changes?.[i];
          const time = row
            ? row.start + row.duration / 2
            : phase + (i - 1) * clock.period + duration / 2;
          const frame = sampleRoute(clock.route, time).frame;
          return Rigid.preparePoint(frame)({ x: sole.x, y: 0, z: station });
        })
      : undefined;
  const smooth = Unit.smoothstep;
  function local(
    q: IAutoMovieQuaternion,
    basis: IAutoMovieQuaternion,
  ): IAutoMovieQuaternion {
    return Q.multiply(Q.multiply(Q.inverse(basis), q), basis);
  }
  const foldLink: string | undefined =
    swingFold && chain.length >= 4 && swingFold.link === chain[foldIndex]
      ? chain[foldIndex]
      : undefined;
  return Object.assign(
    function target(
      t: number,
      toBody?: (point: IAutoMovieVector3) => IAutoMovieVector3,
      up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 },
      localPoint?: (point: IAutoMovieVector3) => IAutoMovieVector3,
      initialClinicalAngles?: Readonly<Partial<Record<string, readonly number[]>>>,
      readStanceFold?: (boundaryTime: number) => number | undefined,
    ) {
    const index = changes
      ? routeIndex(changes, t, (row) => row.start)
      : Math.floor((t - phase) / clock.period) + 1;
    const row = changes?.[index];
    const on = row?.start ?? phase + (index - 1) * clock.period;
    const off = on + (row?.duration ?? duration);
    const next = changes?.[index + 1]?.start ?? on + clock.period;
    const swing: number = Math.max(0, (t - off) / (next - off));
    const lift: number = smooth(2 * Math.min(swing, 1 - swing));
    const planted =
      anchors && localPoint
        ? localPoint(
            swing
              ? V.addScaled(
                  anchors[index]!,
                  V.subtract(anchors[index + 1]!, anchors[index]!),
                  smooth(swing),
                )
              : anchors[index]!,
          )
        : undefined;
    const step: IAutoMovieVector3 = {
      x: planted?.x ?? sole.x,
      y: lift * (row?.height ?? height),
      z:
        planted?.z ??
        station + speed! * (duration / 2 - (t - on) + smooth(swing) * clock.period),
    };
    const peakTurn = row ? row.fold * (swingFold?.direction ?? 1) : peak;
    const folded = peakTurn * lift;
    const override = figure?.(t, id, step, folded);
    const destination = override?.tip ?? step;
    const tip = toBody ? toBody(destination) : destination;
    const blade = offset
      ? Rotation.axisAngle(
          { x: 1, y: 0, z: 0 },
          -Math.atan2(tip.z - parent.position.z, parent.position.y) *
            Rotation.RAD2DEG *
            follow,
        )
      : Q.identity();
    const pivot = offset
      ? V.add(parent.position, Q.rotateVector(blade, arm))
      : top.position;
    let turn = override?.fold ?? folded;
    let continuousFold = false;
    if (
      clinical &&
      flex &&
      foldLink &&
      readStanceFold &&
      swing > 0 &&
      swing < 1 &&
      peakTurn !== 0 &&
      (override === undefined || override.fold === folded)
    ) {
      const offAngle = readStanceFold(off);
      const nextAngle = readStanceFold(next);
      const a = offAngle ?? nextAngle;
      const b = nextAngle ?? offAngle;
      if (a !== undefined && b !== undefined) {
        const base = a + (b - a) * smooth(swing);
        const blended = base + (peakTurn - base) * lift;
        turn = range
          ? Math.max(range.min, Math.min(range.max, blended))
          : blended;
        continuousFold = true;
      }
    }
    if (turn && (!flex || (range && (turn < range.min || turn > range.max))))
      return null;
    const angle = turn || continuousFold ? flex!(turn) : null;
    const solver =
      !clinical && angle
        ? prepareLimbIK(
            first,
            V.add(
              proximal,
              Q.rotateVector(local(angle, Q.inverse(hinge.rotation)), distal),
            ),
          )
        : bind;
    if (solver && !solver.success) return null;
    const maximum = solver ? solver.maximum : reach!;
    const centre = clinical ? parent.position : pivot;
    const delta = V.subtract(tip, centre);
    // The normal stays vertical in the world even when a load pitches the trunk.
    const vertical = V.dot(delta, up);
    const lateral = V.length(V.cross(delta, up));
    if (lateral > maximum) return null;
    // Ozz 744eb9d9 samples/foot_ik/sample_foot_ik.cc:257-286 takes
    // the largest necessary pelvis drop. Intersect each reach sphere
    // with the vertical through its target before taking that maximum.
    const depth: number = Math.sqrt((maximum - lateral) * (maximum + lateral));
    const sink: number = Math.max(0, -vertical - depth);
    const maxDrop: number = Math.max(0, -vertical);
    // Keep warm-start seed immutable across intermediate drop rounds so an
    // unreachable shallow drop neither corrupts nor discards branch continuity.
    const warmSeed: number[] = [];
    if (clinical && initialClinicalAngles) {
      let hasSeed = false;
      for (const spec of clinical.chainSpec) {
        const prev = initialClinicalAngles[spec.id];
        if (prev && prev.length === spec.turns.length) {
          for (const val of prev) warmSeed.push(val);
          hasSeed = true;
        } else {
          for (let k = 0; k < spec.turns.length; ++k) warmSeed.push(0);
        }
      }
      if (!hasSeed) warmSeed.length = 0;
    }
    function apply(
      drop: number,
      rotations: Record<string, IAutoMovieQuaternion>,
      clinicalAngles?: Record<string, readonly number[]>,
    ): ApplyResult {
      const point = V.addScaled(delta, up, drop);
      if (clinical) {
        const fixed: Record<string, IAutoMovieQuaternion> = {};
        if (offset) fixed[chain[0]!] = local(blade, parent.rotation);
        if (angle) fixed[chain[foldIndex]!] = angle;
        const targetPoint = V.addScaled(tip, up, drop);
        const attemptSeed = warmSeed.length > 0 ? warmSeed.slice() : undefined;
        let error = clinical(
          targetPoint,
          rotations,
          fixed,
          attemptSeed,
          clinicalAngles,
        );
        if (!error) return { ok: true, correction: 0 };
        // Intersect the reachable set's tangent at the closest point with
        // the vertical through the target. A compensating root drop can
        // only close a gap whose normal has a downward component.
        let downward = -V.dot(error, up);
        let correction =
          downward > 0 ? V.dot(error, error) / downward : Infinity;
        if (correction > 0 && correction < -V.dot(point, up)) {
          return { ok: true, correction };
        }
        // Only fall back to a rest cold start when the warm seed cannot be
        // resolved by a downward drop (e.g. trapped against a joint stop).
        if (warmSeed.length > 0) {
          const coldError = clinical(
            targetPoint,
            rotations,
            fixed,
            undefined,
            clinicalAngles,
          );
          if (!coldError) return { ok: true, correction: 0 };
          error = coldError;
          downward = -V.dot(error, up);
          correction =
            downward > 0 ? V.dot(error, error) / downward : Infinity;
          if (correction > 0 && correction < -V.dot(point, up)) {
            return { ok: true, correction };
          }
        }
        // When C1 stance-blended swing fold over-constrains an extreme gallop
        // swing target, fall back to the raw authored lift-scaled fold.
        if (continuousFold && turn !== folded) {
          const fallbackFixed: Record<string, IAutoMovieQuaternion> = {};
          if (offset) fallbackFixed[chain[0]!] = local(blade, parent.rotation);
          if (folded) fallbackFixed[chain[foldIndex]!] = flex!(folded);
          const fallbackError = clinical(
            targetPoint,
            rotations,
            fallbackFixed,
            undefined,
            clinicalAngles,
          );
          if (!fallbackError) return { ok: true, correction: 0 };
          downward = -V.dot(fallbackError, up);
          correction =
            downward > 0
              ? V.dot(fallbackError, fallbackError) / downward
              : Infinity;
          if (correction > 0 && correction < -V.dot(point, up)) {
            return { ok: true, correction };
          }
        }
        return {
          ok: false,
          reason:
            "No vertical adjustment reaches " +
            id +
            " at " +
            t +
            " s. Residual in metres " +
            JSON.stringify(error) +
            ".",
          residual: error,
        };
      }
      if (!solver?.success)
        return { ok: false, reason: "No stride solution for " + id + "." };
      if (V.length(point) < solver.minimum)
        return {
          ok: false,
          reason: "Stride compresses " + id + " beyond reach.",
        };
      const fit = solver.solve({ point, pole, twistRadians: 0, weight: 1 });
      if (!fit.success)
        return { ok: false, reason: "No stride solution for " + id + "." };
      if (offset) rotations[chain[0]!] = local(blade, parent.rotation);
      rotations[upper] = local(
        Q.multiply(Q.inverse(blade), fit.upper),
        top.rotation,
      );
      rotations[middle] = local(fit.lower, knee.rotation);
      if (angle) rotations[chain[foldIndex]!] = angle;
      return { ok: true, correction: 0 };
    }
    return { id, sink, maxDrop, tip, apply };
    },
    {
      isClinical: Boolean(clinical),
      clinicalSpec: clinical ? clinical.chainSpec : [],
      foldLink,
    },
  );
}

type ApplyResult =
  | { readonly ok: true; readonly correction: number }
  | {
      readonly ok: false;
      readonly reason: string;
      readonly residual?: IAutoMovieVector3;
    };
