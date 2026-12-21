import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryMath as Math3,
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
import { FOOT_BEARING as BEARING } from "../human-support/FOOT_BEARING";
import { readSupport } from "./readSupport";
import { prepareJointRates } from "./prepareJointRates";
import { sameJointFrames } from "./sameJointFrames";

// HUMAN_AUDIT_PLANT_SPEED at c86e551ac2^, metres per second in the support frame.
const PLANT_SPEED = 0.05;

export function prepareHumanAudit(
  reader: Reader, id: string, full: boolean, interval: Reader["interval"],
  displayed?: Parameters<typeof prepareContinuity>[3],
) {
  const rig = rigsOf(reader)?.get(id);
  // Independently summed events can be adjacent doubles. At this one
  // clock tick a single rounding of a body-sized FK coordinate can look
  // like metres per second. Keep both samples and every resolved jump.
  const resolution = Number.EPSILON * (rig?.stature ?? 0);
  function rounded(a: Vector, b: Vector, start: number, end: number): boolean {
    return end - start <= Number.EPSILON * end && Math3.adjacentFloat64(start, true) === end &&
      V.horizontalDistance(a, b) <= resolution;
  }
  function groundSpeed(a: Vector, b: Vector, start: number, end: number): number {
    return rounded(a, b, start, end) ? 0 : V.horizontalDistance(a, b) / (end - start);
  }
  const profile = rig?.geometry ?? rig?.segments ?? rig?.profile;
  const path = full ? prepareContinuity(reader, id, true, displayed) : undefined;
  const self = full && profile ? preparePairs(profile, null) : undefined;
  const solids = full ? profile?.segments.flatMap((segment) => segment.shapes.map((shape) => ({
    bone: segment.bone, lowest: Geometry.preparePhysicalShapeBoundsLowest(shape),
  }))) : undefined;
  const range = prepareRange(rig?.skeleton);
  const actions = reader.actions.filter((a) => a.performer === id && a.interval.end >= interval.start &&
    a.interval.start <= interval.end);
  const releasedSimulations = reader.simulations.filter(({ window }) => window.released?.includes(id));
  const freeBaseActions = actions.filter((a) =>
    a.entryBase === a.exitBase && (a.entryBase === "airborne" || a.entryBase === "immersed"));

  const initial = new Map<Reader.IContact, Map<string, Vector>>();
  const worst = new Map<string, Human.IFinding>();
  const errors = new Map<string, IAutoMovieConstraintError>();
  const faults: Human.IFinding[] = [];
  const samples: number[] = [];
  let firstCenter: Vector | null = null;
  let priorFeet: Reader.IContact[] = [];
  let previousLoads: Reader.IContact[] = [];
  const airborne = rig?.airborne ?? [];
  let priorTime: number | undefined;
  let previous: Vector | null = null;
  let secant: Vector | undefined;
  let baseline = 0;
  let previousMass: Vector | null = null;
  let previousSole: ReturnType<typeof humanSignature>["sockets"] | undefined;
  let floor: { contact: Reader.IContact; local: ReturnType<typeof Rigid.prepareLocalPoint> } | undefined;
  let previousSupports: NonNullable<ReturnType<typeof readSupport>>[] = [];
  const lastPlant = new Map<Reader.IContact, { anchor: string; local: Vector; time: number }>();
  const rates = path && prepareJointRates(path.sample, record, unresolved);
  let previousJoints: ReturnType<typeof humanSignature>["joints"] | undefined;
  function unresolved(axis: string, time: number, reason: string, path = id): void {
    const key = path === id ? axis : `${axis}\0${path}`;
    if (errors.has(key)) return;
    errors.set(key, { domain: "constraint", kind: "coverage", severity: "error", axis, path, value: time,
      expected: "retained evidence for " + axis, reason, location: { filmTime: time },
      fix: "Supply the required physical profile, supports and observations." });
  }
  function record(check: string, time: number, where: string, value: number, limit: number): void {
    if (Math3.overflowsBinary64(value)) unresolved(check, time, "The measurement is unrepresentable.");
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
    for (const c of reader.contacts) {
      if (c.performer !== id || c.end < interval.start || c.start > interval.end) continue;
      if (c.start > c.end || !actions.some((a) => a.action === c.action &&
          a.interval.start <= c.start && c.end <= a.interval.end))
        timing(c.start, c.action + " has an invalid " + c.part + " window.");
    }
  }
  function capture(time: number, center: Vector, velocity: Vector, supports: typeof previousSupports): void {
    const outside = balanceSample(center, velocity, supports);
    if (outside === null) unresolved("balance", time, "A horizontal support polygon and mass height are required.");
    else {
      samples.push(time);
      record("balance", time, "capture point", outside, 0);
    }
  }
  function observe(
    sample: Reader.ISample, row: Reader.ISubject, bearing: Reader.IContact[],
    world?: Parameters<typeof humanSignature>[2],
  ) {
    const time = sample.filmSecond;
    const signature = humanSignature(row, rig, world);
    const center = signature.centre();
    const feet: Reader.IContact[] = [];
    for (let i = 0; i < bearing.length; ++i) {
      const c = bearing[i]!;
      if (c.part === "leftFoot" || c.part === "rightFoot") feet.push(c);
    }
    let solved = false;
    for (let i = 0; i < releasedSimulations.length; ++i) {
      const w = releasedSimulations[i]!.window;
      if (w.start <= time && time <= w.end) {
        solved = true;
        break;
      }
    }
    const supports: typeof previousSupports = [];
    const lastFloor = floor;
    let incoming: typeof floor;
    floor = undefined;
    for (let i = 0; i < bearing.length; ++i) {
      const c = bearing[i]!;
      const support = readSupport(reader, sample, signature, c);
      if (support?.patch.length) supports.push(support);
      if (full && !solved && support && (c.part === "leftFoot" || c.part === "rightFoot" || c.support.kind === "ground")) {
        const isIncoming = c === lastFloor?.contact;
        const continues = c.end > time;
        const floorContinues = floor ? floor.contact.end > time : false;
        const isFoot = c.part === "leftFoot" || c.part === "rightFoot";
        const floorIsFoot = floor && (floor.contact.part === "leftFoot" || floor.contact.part === "rightFoot");
        const winsFloor = !floor || (continues && !floorContinues) ||
          (continues === floorContinues && ((isFoot && !floorIsFoot) || (isFoot === !!floorIsFoot && c.end > floor.contact.end)));
        if (isIncoming || winsFloor) {
          // A rotated bar affordance (such as a ladder rung whose local +Y faces horizontally)
          // does not align local +Y with vertical up; measure free-foot clearance and horizontal
          // skate in a level frame at the bearing height while keeping ground/level frames exact.
          const levelFrame = support.frame.rotation.x || support.frame.rotation.z
            ? { position: support.point ?? support.frame.position, rotation: { x: 0, y: 0, z: 0, w: 1 } }
            : support.frame;
          const placed = { contact: c, local: Rigid.prepareLocalPoint(levelFrame) };
          if (isIncoming) incoming = placed;
          if (winsFloor) floor = placed;
        }
      }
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
      if (c.support.kind === "ground") record("afloat", time, c.part, y, BEARING);
      if (c.kind === "plant") {
        const last = lastPlant.get(c);
        if (last && last.time === priorTime && last.anchor === support.anchor && time > last.time)
          record("loose", time, c.part,
            groundSpeed(last.local, support.local, last.time, time), PLANT_SPEED);
        lastPlant.set(c, { anchor: support.anchor, local: support.local, time });
      }
    }
    if (full && !solved && previousJoints && priorTime !== undefined && time > priorTime) {
      const suspended = !bearing.some((c) => c.support.kind === "ground" && c.start < time) &&
        bearing.some((c) => c.kind === "bear" && c.support.kind === "person" &&
          (c.part === "chest" || c.part === "back" || c.part === "seat"));
      for (const side of ["Left", "Right"] as const) {
        const part = side === "Left" ? "leftFoot" : "rightFoot";
        const now = signature.point(part), was = previousJoints.get(part)?.position;
        if (!now || !was || suspended || feet.some((c) => c.part === part && c.start < time) ||
            airborne.some((span) => span.start < time && span.end > priorTime!)) continue;
        if (!incoming || !lastFloor || !previousSole) {
          if (!V.equals(now, was)) unresolved("skate", time, "Missing continuous support frame for the free foot.");
          continue;
        }
        const a = previousSole(side), b = signature.sockets(side);
        if (!a || !b) {
          if (!V.equals(now, was)) unresolved("skate", time, "Missing displayed sole points for the free foot.");
          continue;
        }
        for (let i = 0; i < a.length; ++i) {
          const x = lastFloor.local(a[i]!), y = incoming.local(b[i]!);
          if (x.y <= BEARING && y.y <= BEARING)
            record("skate", time, part, groundSpeed(x, y, priorTime, time), PLANT_SPEED);
        }
      }
    }
    previousSole = signature.sockets;
    // Grip loads participate in statics only. At a contact handoff the
    // inclusive windows can overlap, so never extend a secant across it.
    if (!solved && bearing.some((c) => c.kind === "grip") && supports.length !== bearing.length)
      unresolved("statics", time, "A loaded grip lacks a displayed material frame.");
    const double = !solved && feet.length === 2 && bearing.length === 2 && feet[0]!.part !== feet[1]!.part;
    const covered = double && center && supports.length === feet.length;
    const adjacent = covered && previous && priorTime !== undefined && time > priorTime &&
      priorFeet.length === feet.length && feet.every((foot, i) => foot === priorFeet[i]) &&
      !airborne.some((span) => span.start < time && span.end > priorTime!);
    if (!adjacent) secant = undefined;
    if (firstCenter && !adjacent) {
      unresolved("balance", priorTime!, "No neighbouring observation on the same bearing feet.");
      firstCenter = null;
    }
    if (double && !covered)
      unresolved("balance", time, "The mass profile or a bearing patch is missing.");
    else if (adjacent && previous && center && priorTime !== undefined) {
      // Pinocchio b4a22836 unittest/com.cpp:239-252. Sampled secants only.
      // Keep the preceding origin for two observations separated only
      // by rounding. Never extend that baseline across a contact change.
      if (!rounded(previous, center, priorTime, time)) {
        secant = previous;
        baseline = priorTime;
      }
      const velocity = secant ? V.scale(V.subtract(center, secant), 1 / (time - baseline))
        : { x: 0, y: 0, z: 0 };
      if (firstCenter) capture(priorTime, firstCenter, velocity, previousSupports);
      capture(time, center, velocity, supports);
      firstCenter = null;
    } else if (covered && previousMass && priorTime !== undefined && time > priorTime &&
        Math.max(feet[0]!.start, feet[1]!.start) === Math.min(feet[0]!.end, feet[1]!.end) &&
        feet.some((foot) => foot.start <= priorTime! && foot.end === time) &&
        !airborne.some((span) => span.start < time && span.end > priorTime!)) {
      // An instantaneous transfer has no interior double-support sample.
      // Measure its incoming secant on the departing foot, before impact.
      capture(time, center, V.scale(V.subtract(center, previousMass), 1 / (time - priorTime)), supports);
    } else if (covered) firstCenter = center;
    else if (!solved && !bearing.length && !airborne.some((span) => span.start <= time && time <= span.end) &&
        !freeBaseActions.some((a) => a.interval.start <= time && time <= a.interval.end))
      unresolved("balance", time, "The performance has no resolved bearing contacts.");
    if (rates && previousJoints && priorTime !== undefined) rates(previousJoints, signature.joints, priorTime, time);
    priorFeet = covered ? feet : [];
    previousMass = solved ? null : center;
    previous = covered ? center : null;
    priorTime = time;
    previousSupports = supports;
    if (!full) return signature;
    if (path && !path.observe(time, signature.joints))
      for (const axis of ["jump", "turn"]) unresolved(axis, time, "A joint pose is missing or changed identity.");
    const loaded = !solved && bearing.length > 0 && bearing.every((c) => c.load !== undefined);
    const stationary = loaded && previousJoints && previousLoads.length === bearing.length &&
      bearing.every((c, i) => c === previousLoads[i]) && sameJointFrames(previousJoints, signature.joints);
    previousLoads = bearing;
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
    if (stationary) {
      if (!center || !rig?.stature || supports.length !== bearing.length)
        unresolved("statics", time, "Load-weighted statics require body mass, contact points and measured stature.");
      // For a decoded track, stationarity here means a zero sampled
      // secant across identical displayed carriers and unchanged loads.
      else if (!world && (row.velocity === null || row.angularVelocity === null))
        unresolved("statics", time, "The pose has no unique rate.");
      else if (world || (row.velocity && row.angularVelocity &&
          V.length(row.velocity) === 0 && V.length(row.angularVelocity) === 0)) {
        let total = 0;
        let sum: Vector = { x: 0, y: 0, z: 0 };
        for (const [i, c] of bearing.entries()) {
          const support = supports[i]!;
          const point = c.kind !== "grip" && c.material ? Rigid.preparePoint(support.frame)(c.material.point) : support.point;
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
