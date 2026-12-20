import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryPhysics as Geometry,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRomTolerance as tolerance,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanAnkleDorsiflexion } from "@automovie/human";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieConstraintError,
  IAutoMovieMotionHumanVerdicts as Human,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFinding } from "../motion/motionFinding";
import { rigsOf } from "../performance/retainedRigs";
import { balanceSample } from "./balanceSample";
import { humanSignature } from "./humanSignature";
import { placeFinding } from "./placeFinding";
import { prepareContinuity } from "./prepareContinuity";
import { preparePairs } from "./preparePairs";
import { prepareRange } from "./prepareRange";
import { readSupport } from "./readSupport";

export function prepareHumanAudit(reader: Reader, id: string, full: boolean, interval: Reader["interval"]) {
  const rig = rigsOf(reader)?.get(id);
  const profile = rig?.geometry ?? rig?.segments ?? rig?.profile;
  const path = full ? prepareContinuity(reader, id, true) : undefined;
  const self = full && profile ? preparePairs(profile, null) : undefined;
  const solids = full ? profile?.segments.flatMap((segment) => segment.shapes.map((shape) => ({
    bone: segment.bone, lowest: Geometry.preparePhysicalShapeBoundsLowest(shape),
  }))) : undefined;
  const range = prepareRange(rig?.skeleton);
  const actions = reader.actions.filter((a) => a.performer === id && a.interval.end >= interval.start &&
    a.interval.start <= interval.end);
  const contacts = reader.contacts.filter((c) => c.performer === id && c.end >= interval.start && c.start <= interval.end);
  const initial = new Map<Reader.IContact, Map<string, Vector>>();
  const worst = new Map<string, Human.IFinding>();
  const errors = new Map<string, IAutoMovieConstraintError>();
  const faults: Human.IFinding[] = [];
  const samples: number[] = [];
  let firstCenter: Vector | null = null;
  let priorTime: number | undefined;
  let previous: Vector | null = null;
  let previousSupports: NonNullable<ReturnType<typeof readSupport>>[] = [];
  const lastMove = new Map<string, Vector>();
  let previousJoints: ReturnType<typeof humanSignature>["joints"] | undefined;
  function unresolved(axis: string, time: number, reason: string, path = id): void {
    const key = path === id ? axis : JSON.stringify([axis, path]);
    if (errors.has(key)) return;
    errors.set(key, { domain: "constraint", kind: "coverage", severity: "error", axis, path, value: time,
      expected: "retained evidence for " + axis, reason, location: { filmTime: time },
      fix: "Supply the required physical profile, supports and observations." });
  }
  function record(check: string, time: number, where: string, value: number, limit: number): void {
    if (!(Math.abs(value) <= Number.MAX_VALUE)) unresolved(check, time, "The measurement is unrepresentable.");
    else if (value > limit && value > (worst.get(check)?.value ?? -Infinity))
      worst.set(check, placeFinding(reader, id, time, check, where, value, limit));
  }
  function timing(time: number, text: string): void {
    faults.push(placeFinding(reader, id, time, "timing", text, 0, 0));
  }
  if (full) {
    for (const row of actions) {
      const { start, end } = row.interval;
      if (end < start || (row.decisive !== null && (row.decisive < start || row.decisive > end)))
        timing(start, row.action + " has an invalid interval or decisive instant.");
      for (const instant of [...row.instants, ...row.events])
        if (!(start <= instant.filmSecond && instant.filmSecond <= end))
          timing(start, row.action + " has an out-of-range anchor " + instant.name + ".");
    }
    for (const c of contacts)
      if (c.start > c.end || !actions.some((a) => a.action === c.action &&
          a.interval.start <= c.start && c.end <= a.interval.end))
        timing(c.start, c.action + " has an invalid " + c.part + " window.");
  }
  function capture(time: number, center: Vector, velocity: Vector, supports: typeof previousSupports): void {
    const outside = balanceSample(center, velocity, supports);
    if (outside === null) unresolved("balance", time, "A horizontal support polygon and mass height are required.");
    else {
      samples.push(time);
      record("balance", time, "capture point", outside, 0);
    }
  }
  function observe(sample: Reader.ISample, row: Reader.ISubject) {
    const time = sample.filmSecond;
    const signature = humanSignature(row, rig);
    const center = signature.centre();
    const active = contacts.filter((c) => c.start <= time && time <= c.end);
    const bearing = active.filter((c) => c.load !== 0 && c.kind !== "grip" && c.kind !== "strike");
    const feet = bearing.filter((c) => c.part === "leftFoot" || c.part === "rightFoot");
    const solved = reader.simulations.some(({ window }) => window.start <= time && time <= window.end &&
      window.released?.includes(id));
    const supports: typeof previousSupports = [];
    for (const c of bearing) {
      const support = readSupport(reader, sample, signature, c);
      if (support?.patch.length) supports.push(support);
      if (!full || solved || (c.kind !== "plant" && c.kind !== "pivot")) continue;
      if (!support?.local) {
        for (const axis of ["slip", "lift", "afloat"]) unresolved(axis, time, "Missing displayed contact point.");
        continue;
      }
      const anchors = initial.get(c) ?? new Map<string, Vector>();
      initial.set(c, anchors);
      const origin = anchors.get(support.anchor) ?? support.local;
      anchors.set(support.anchor, origin);
      const slip = V.horizontalDistance(origin, support.local);
      record("slip", time, c.part, slip, Film.FILM_SLIP);
      const y = support.local.y - (c.support.kind === "ground" ? 0 : origin.y);
      record("lift", time, c.part, y, Film.FILM_SLIP);
      if (c.support.kind === "ground" && y > 0)
        unresolved("afloat", time, "The sole height has no independently supported bearing threshold.");
      if (slip > 0) unresolved("loose", time, "No measured plant speed limit is available.");
    }
    const double = !solved && new Set(feet.map((c) => c.part)).size === 2 && feet.length === bearing.length;
    if (double) {
      if (!center || supports.length !== feet.length || !supports.every((s) => s.patch.length))
        unresolved("balance", time, "The mass profile or a bearing patch is missing.");
      else if (previous && priorTime !== undefined) {
        // Pinocchio b4a22836 unittest/com.cpp:239-252. Sampled secants only.
        const velocity = V.scale(V.subtract(center, previous), 1 / (time - priorTime));
        if (firstCenter) capture(priorTime, firstCenter, velocity, previousSupports);
        capture(time, center, velocity, supports);
      } else firstCenter = center;
    } else if (!solved && !bearing.length && !actions.some((a) => a.interval.start <= time &&
      time <= a.interval.end && a.entryBase === a.exitBase &&
      (a.entryBase === "airborne" || a.entryBase === "immersed" || a.entryBase === "hanging")))
      unresolved("balance", time, "The performance has no resolved bearing contacts.");
    if (firstCenter && priorTime !== undefined) {
      if (!double || !center || !previous) unresolved("balance", priorTime, "No neighbouring mass observation.");
      firstCenter = null;
    }
    previous = center;
    priorTime = time;
    previousSupports = supports;
    if (!full) return signature;
    if (path && !path.observe(time, signature.joints))
      for (const axis of ["jump", "turn"]) unresolved(axis, time, "A joint pose is missing or changed identity.");
    const hips = signature.point("hips");
    const priorHips = previousJoints?.get("hips");
    const travel = hips && priorHips && V.subtract(hips, priorHips.position);
    if (previousJoints) for (const [name, frame] of signature.joints) {
      const before = previousJoints.get(name);
      if (!before) continue;
      const move = V.subtract(frame.position, before.position);
      const last = lastMove.get(name);
      if (last && V.dot(last, move) < 0)
        unresolved("reversal", time, "The change of direction has no supported reversal limit.");
      lastMove.set(name, move);
      if (!travel || !V.equals(move, travel))
        unresolved("speed", time, "No supported relative joint speed ceiling is available for this motion.");
      if ((name === "leftFoot" || name === "rightFoot") && V.length(move) > 0 &&
          !feet.some((c) => c.part === name))
        unresolved("skate", time, "No supported skating speed threshold is available.");
    }
    previousJoints = signature.joints;
    const overlap = self?.(signature.joints);
    if (!overlap) unresolved("tangle", time, "Self-contact requires posed physical segments.");
    else record("tangle", time, overlap.where, overlap.depth, Film.FILM_SELF);
    const measured = range(row);
    if (!measured) unresolved("range", time, "No displayed joint coordinates were retained.");
    else record("range", time, measured.where, measured.value, tolerance);
    for (const limb of row.limbs) for (const limit of limb.limits)
      record("range", time, limit.joint + "." + limit.axis, limit.excessDegrees, tolerance);
    if (!solved) for (const joint of row.motion?.pose.joints ?? [])
      if ((joint.bone === "leftFoot" || joint.bone === "rightFoot") &&
          !feet.some((c) => c.part === joint.bone) && joint.flexion !== null)
        record("unloaded", time, joint.bone, joint.flexion, AutoMovieHumanAnkleDorsiflexion.unloaded + tolerance);
    if (bearing.length && bearing.every((c) => c.load !== undefined) && !solved) {
      if (!center || !rig?.stature || supports.length !== bearing.length)
        unresolved("statics", time, "Load-weighted statics require body mass, contact points and measured stature.");
      else if (row.velocity === null || row.angularVelocity === null)
        unresolved("statics", time, "The pose has no unique rate.");
      else if (V.length(row.velocity) === 0 && V.length(row.angularVelocity) === 0) {
        let total = 0;
        let sum: Vector = { x: 0, y: 0, z: 0 };
        for (const [i, c] of bearing.entries()) {
          const support = supports[i]!;
          const point = c.material ? Rigid.preparePoint(support.frame)(c.material.point) : support.point;
          if (!point) {
            unresolved("statics", time, "A load has no material point.");
            break;
          }
          total += c.load!;
          sum = V.addScaled(sum, point, c.load!);
        }
        if (total > 0 && !errors.has("statics"))
          record("statics", time, "load centre", V.horizontalDistance(center, V.scale(sum, 1 / total)),
            0.02 * rig.stature);
      }
    }
    for (const c of bearing) if (c.support.kind === "ground") {
      const ground = c.support;
      const relative = ground.frame && Rigid.prepareRelative(ground.frame);
      if (!solids?.length) unresolved("floor", time, "Floor clearance requires posed physical segments.");
      for (const solid of solids ?? []) {
        const frame = signature.joints.get(solid.bone);
        if (!frame) unresolved("floor", time, "A segment pose is missing.");
        else record("floor", time, solid.bone, relative ? -solid.lowest(relative(frame)) :
          (ground.height ?? 0) - solid.lowest(frame), Film.FILM_SLIP);
      }
    }
    return signature;
  }
  function finish(): Motion.ICheck {
    if (firstCenter && priorTime !== undefined)
      unresolved("balance", priorTime, "The capture point needs a neighbouring mass observation.");
    const failure = worst.get("balance");
    const error = errors.get("balance");
    return { condition: ["human-balance", id], interval, samples, evidence: [],
      verdict: failure ? { type: "violation", representation: "proxy", witness: { filmTime: failure.time } } :
        error ? { type: "undecided", representation: "proxy", reason: error.reason } :
          samples.length ? { type: "sampled" } : { type: "empty" },
      findings: error ? [motionFinding("motion.audit", "uncertain", [id, "balance"], id,
        error.expected, error.reason, error.fix)] : [] };
  }
  return { observe, finish, errors, worst, faults, profile, unresolved, path };
}
