import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryHumanoidRomOperations as Rom,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { FOOT_BEARING } from "../human-support/FOOT_BEARING";
import { motionFailure } from "../motion/motionFailure";
import { motionFinding } from "../motion/motionFinding";
import type { ITravelClock } from "./ITravelClock";
import type { ITravelInput } from "./ITravelInput";
import { PRESSURE_INSIDE } from "./PRESSURE_INSIDE";
import { scaleTravelClock } from "./scaleTravelClock";
import { travelBearingWait } from "./travelBearingWait";

// Preferred turning cadence (PMID 21653821) and the fast walking bound
// for externally timed routes (Murtagh et al. 2021, 0.93 m reference leg).
const PREFERRED = 0.25;
const WALK_LIMIT = 1.72 ** 2 / (Gravity.STANDARD * 0.93);
// Perry & Burnfield sagittal excursions and Winter segment proportions.
const LONGEST = Math.sin(28 * Math.PI / 180) + Math.sin(20 * Math.PI / 180);
// The hip extends by 20 degrees behind the body before the foot leaves (Perry & Burnfield 2010, ch. 6).
const TRAILING = Math.sin(20 * Math.PI / 180);
// A stopping body shortens its last step to this share of the others. The share is an estimate.
const CLOSING = 0.6;
// The ball of the foot lies at this share of its length from the heel (Hawes and Sovak 1994, Ergonomics 37:1213).
const BALL = 0.73;
const LIFT = ((0.53 - 0.285) * (1 - Math.cos(20 * Math.PI / 180)) +
  (0.285 - 0.039) * (1 - Math.cos(Math.PI / 8))) / 0.53;

const angle = Rom.ANKLE_DORSIFLEXION.unloaded * Math.PI / 180;
const sine = Math.sin(angle), cosine = Math.cos(angle);

// IHMC 4d2cfccb, simplePlanners/TurnWalkTurnPlanner.java:144-153,
// 169-223,330-352 and TurnWalkTurnPlannerTest.java:57-68,124-135.
// Explicit steps bypass body scaling and describe one straight walk.
export function prepareTravelClock(
  { part, entry, measure, seconds: agreed, resolved, allowStationary }: ITravelInput,
): IAutoMovieResult<ITravelClock, Registry.IRelative<string>, null> {
  const route: ITravelInput["part"]["props"] = part.props;
  const { steps: authored, target, facing, arrivalFacing, pace, stride = 1 } = route;
  const hip = authored ? undefined : measure?.hipHeight;
  const errors: Registry.IRelative<string>[] = [];
  const owner: string = "motion.travel";
  function unsupported(key: string, value: unknown, reason: string): void {
    errors.push(
      motionFinding(
        owner,
        "service",
        ["props", key],
        typeof value === "string" || typeof value === "boolean" || typeof value === "number"
          ? value
          : null,
        "a straight level walk from rest with regular steps",
        reason,
        "Supply regular steps or a measured walking pace.",
      ),
    );
  }
  const fr = pace === undefined
    ? (route.gait?.froude ?? PREFERRED)
    : "froude" in pace
      ? pace.froude
      : pace.speed > 0
        ? pace.speed ** 2 / (Gravity.STANDARD * pace.hipHeight)
        : NaN;
  if (
    agreed !== undefined &&
    (authored ||
    (route.pace !== undefined &&
    route.pace.duty === undefined) ||
    agreed <= 0)
  )
    return motionFailure(owner, "timing", agreed, "one positive walking duration",
      "Shared timing requires an unpaced route without an independent step clock.");
  if (!authored) {
    if (!(hip && hip > 0 && Number.isFinite(hip)))
      unsupported("steps", null, "A walking pace requires a positive measured hip height.");
    if (!(fr > 0 && Number.isFinite(fr)))
      unsupported("pace", fr, "The reference speed and hip height must give a positive finite Froude number.");
    if (pace?.duty !== undefined && !(pace.duty > 0 && pace.duty < 0.5))
      unsupported("pace", pace.duty, "A running foot must unload before the opposite foot lands.");
    if (pace?.duty !== undefined && !(measure?.thigh && measure.shank))
      unsupported("pace", pace, "Running needs both measured leg segments.");
    if (!(stride >= 0.6 && stride <= 1.3))
      unsupported("stride", stride, "The stride is outside the walking domain.");
    for (const key of ["station", "cadence"] as const)
      if (route[key] !== undefined)
        unsupported(key, route[key], "This control needs a separate step law.");
  } else {
    for (const field of ["length", "period", "swing", "lift"] as const) {
      const value: number = authored[field];
      if (!(value > 0 && value <= (field === "swing" ? 1 : Number.MAX_VALUE)))
        errors.push(motionFinding(owner, "range", ["props", "steps", field], value,
          field === "swing" ? "a fraction in (0, 1]" : "a positive finite value",
          "The step dimension is outside the walking domain.", "Correct the step " + field + "."));
    }
    for (const key of ["pace", "stride", "station", "cadence"] as const)
      if (route[key] !== undefined)
        unsupported(key, route[key], "This control competes with the step plan.");
  }
  for (
    const key of
    ["delay", "load", "avoid", "within", "manner", "on", "pass"] as const
  )
    if (route[key] !== undefined)
      unsupported(key, route[key], "This route needs an additional movement law.");
  if (route.track && resolved?.stationary === false)
    unsupported("track", route.track, "The destination must be stationary.");
  let pelvisDrop: number | undefined;
  let heels: number | undefined;
  let arms: ITravelClock["arms"];
  if (route.gait) {
    const { swing, lift, froude: gaitFroude, bob, heels: gaitHeels, arms: gaitArms, ...style } = route.gait;
    if (Object.values(style).some((item) => item !== undefined) ||
        ((authored ||
          pace?.duty !== undefined) &&
          (swing !== undefined ||
          lift !== undefined)) ||
        (pace !== undefined && gaitFroude !== undefined) ||
        (authored &&
          (gaitFroude !== undefined ||
          bob !== undefined ||
          gaitHeels !== undefined ||
          gaitArms !== undefined)))
      unsupported("gait", route.gait, "The style competes with the selected step law.");
    else if ((swing !== undefined && (swing <= 0 || swing > 1)) ||
        (lift !== undefined && lift <= 0) ||
        (gaitFroude !== undefined && gaitFroude <= 0))
      unsupported("gait", route.gait, "Walking needs positive lift, Froude number and a swing in (0, 1].");
    if (bob !== undefined) {
      if (bob.mean > 0 || bob.amplitude < 0)
        unsupported("gait", route.gait, "Pelvis crouch requires non-positive mean displacement and non-negative amplitude.");
      else if (bob.amplitude !== 0)
        unsupported("gait", route.gait, "Pelvis vertical oscillation needs a separate bob law.");
      else if (hip && bob.mean < 0) pelvisDrop = -bob.mean * hip;
    }
    if (gaitHeels !== undefined) {
      if (pace?.duty !== undefined)
        unsupported("gait", route.gait, "Heel elevation competes with a running flight phase.");
      else if (gaitHeels <= 0 || gaitHeels > 45)
        unsupported("gait", route.gait, "Heel elevation must lie in (0, 45] degrees.");
      else heels = gaitHeels;
    }
    if (gaitArms !== undefined) {
      if (
        gaitArms.shoulder < 0 ||
        gaitArms.elbow < 0 ||
        gaitArms.elbow > 150 ||
        gaitArms.swing < 0
      )
        unsupported("gait", route.gait, "Arm carriage angles must lie within clinical ranges.");
      else
        arms = { shoulder: gaitArms.shoulder, elbow: gaitArms.elbow, swing: gaitArms.swing,
          ...(gaitArms.flexion !== undefined && { flexion: gaitArms.flexion }),
          ...(gaitArms.abduction !== undefined && { abduction: gaitArms.abduction }) };
    }
  }
  if (
    route.armSwing !== undefined &&
    !(route.armSwing >= 0 &&
    route.armSwing <= 2)
  )
    unsupported("armSwing", route.armSwing, "Arm swing must be in [0, 2].");
  if (route.elbows !== undefined && !(route.elbows >= 0 && route.elbows <= 30))
    unsupported("elbows", route.elbows, "Shoulder abduction must be in [0, 30] degrees.");

  let gapDistance: number | undefined;
  if (route.gap !== undefined) {
    const raw = route.gap.distance;
    if (typeof raw === "number") {
      if (Number.isFinite(raw) && raw >= 0) gapDistance = raw;
      else unsupported("gap", raw, "The approach gap must be a non-negative finite distance.");
    } else {
      const upper = measure?.upperArm, fore = measure?.forearm;
      if (
        !(upper &&
        fore &&
        upper > 0 &&
        fore > 0 &&
        Number.isFinite(upper + fore))
      )
        unsupported("gap", raw, "Arm reach requires measured upper arm and forearm lengths.");
      else if (
        !(raw.elbow >= 0 &&
        raw.elbow <= 180 &&
        raw.dropShare >= 0 &&
        raw.dropShare <= 1)
      )
        unsupported("gap", raw, "Use elbow flexion in [0, 180] degrees and a drop share in [0, 1].");
      else {
        // Resolve both segments along and across their angle bisector. The
        // perpendicular components cancel for equal lengths, even at full flexion.
        const half: number = raw.elbow * Math.PI / 360;
        const reach: number = raw.elbow === 180
          ? Math.abs(upper - fore)
          : Math.hypot(
              (upper + fore) * Math.cos(half),
              (upper - fore) * Math.sin(half),
            );
        const drop: number = raw.dropShare * (upper + fore);
        const gap: number = 2 *
          Math.sqrt(reach - drop) *
          Math.sqrt(reach + drop);
        if (Number.isFinite(gap)) gapDistance = gap;
        else unsupported("gap", raw.dropShare, "The requested drop must fit the bent arm's reach.");
      }
    }
    const side = route.gap.from;
    if (
      side !== undefined &&
      side !== "front" &&
      side !== "behind" &&
      side !== "left" &&
      side !== "right"
    )
      unsupported("gap", side, "The approach side must be front, behind, left or right.");
  }

  let goal: IAutoMovieVector3 | undefined;
  let goalRotation: IAutoMovieRigidTransform["rotation"] | undefined;
  const yaw: (degrees: number) => typeof entry.rotation = Q.prepareAxisAngle({
    x: 0,
    y: 1,
    z: 0,
  });
  const heading: number = V.heading(
    Q.rotateVector(entry.rotation, { x: 0, y: 0, z: 1 }),
  );
  let arrival = arrivalFacing === "entry"
    ? heading
    : typeof arrivalFacing === "object"
      ? arrivalFacing.yaw
      : undefined;
  if ("type" in target && target.type === "world") {
    goal = target.transform.position;
    goalRotation = target.transform.rotation;
    if (arrivalFacing === undefined && route.gap === undefined) {
      const rotation = target.transform.rotation;
      if (rotation.x !== 0 || rotation.z !== 0)
        unsupported("target", rotation, "Arrival must be upright.");
      arrival = V.heading(Q.rotateVector(rotation, { x: 0, y: 0, z: 1 }));
    }
  } else if (
    "type" in target &&
    target.type === "root" &&
    target.entity === undefined
  ) {
    goal = entry.position;
    goalRotation = entry.rotation;
  } else if (("type" in target && (((target.type === "site" ||
    target.type === "root") &&
    target.entity !== undefined) ||
      target.type === "kept")) ||
      ("kind" in target &&
        (target.kind === "person" ||
        target.kind === "prop"))) {
    if (resolved?.target) {
      goal = resolved.target.position;
      goalRotation = resolved.target.rotation;
      if (
        arrivalFacing === undefined &&
        route.gap === undefined &&
        "type" in target &&
        goalRotation
      ) {
        if (goalRotation.x !== 0 || goalRotation.z !== 0)
          unsupported("target", goalRotation, "Arrival must be upright.");
        arrival = V.heading(Q.rotateVector(goalRotation, { x: 0, y: 0, z: 1 }));
      }
    } else unsupported("target", target, "The walk needs a resolved target placement.");
  } else if ("kind" in target && target.kind === "point" && !target.normal &&
      (arrivalFacing !== undefined || route.gap !== undefined)) {
    if (target.frame === "world") goal = target.at;
    else if (target.frame === "performer")
      goal = Rigid.preparePoint(entry)(target.at);
    else if (measure?.stature !== undefined)
      goal = Rigid.preparePoint(entry)(V.scale(target.at, measure.stature));
    else unsupported("target", target.frame, "A stature-relative point requires the measured body.");
  } else unsupported("target", target, "The walk needs a fixed floor frame or an oriented route to a point.");

  if (goal && gapDistance !== undefined) {
    let ox = 0, oz = 0;
    const from = route.gap?.from;
    if (from !== undefined) {
      if (!goalRotation) {
        unsupported(
          "gap",
          from,
          "Approaching a named side requires an oriented target frame.",
        );
      } else {
        const local = from === "front"
          ? { x: 0, y: 0, z: 1 }
          : from === "behind"
            ? { x: 0, y: 0, z: -1 }
            : from === "left"
              ? { x: 1, y: 0, z: 0 }
              : { x: -1, y: 0, z: 0 };
        const rotated = Q.rotateVector(goalRotation, local);
        const h = Math.hypot(rotated.x, rotated.z);
        if (h > 1e-9) {
          ox = rotated.x / h;
          oz =
            rotated.z / h;
        } else unsupported("gap", from, "The target orientation has no horizontal side axis.");
      }
    } else {
      const dx = entry.position.x - goal.x;
      const dz = entry.position.z - goal.z;
      const h = Math.hypot(dx, dz);
      if (h > 1e-9) {
        ox = dx / h;
        oz = dz / h;
      } else {
        const fwd = Q.rotateVector(entry.rotation, { x: 0, y: 0, z: 1 });
        const fh = Math.hypot(fwd.x, fwd.z);
        ox = fh > 1e-9 ? -fwd.x / fh : 0;
        oz = fh > 1e-9 ? -fwd.z / fh : -1;
      }
    }
    if (ox !== 0 || oz !== 0) {
      const stopDistance = gapDistance + Math.max(0, resolved?.sternum ?? 0);
      goal = {
        x: goal.x + ox * stopDistance,
        y: entry.position.y,
        z: goal.z + oz * stopDistance,
      };
      if (arrivalFacing === undefined)
        arrival = V.heading({ x: -ox, y: 0, z: -oz });
    }
  }
  const fixed = facing === "entry"
    ? heading
    : typeof facing === "object" && facing.type === "yaw" && !facing.keys?.length
      ? facing.yaw
      : undefined;
  if (
    facing &&
    facing !== "path" &&
    (!Number.isFinite(fixed) ||
    pace?.duty !== undefined)
  )
    unsupported("facing", facing, "A fixed chest heading requires a finite yaw and a walking pace.");
  if ((typeof arrivalFacing === "object" && arrivalFacing.keys?.length) ||
      (arrival !== undefined && !Number.isFinite(arrival)))
    unsupported("arrivalFacing", arrivalFacing, "Arrival needs one finite heading.");
  const delta: IAutoMovieVector3 | undefined = goal &&
    V.subtract(goal, entry.position);
  const distance: number = delta ? Math.hypot(delta.x, delta.z) : 0;
  // Admit a small floor-mat or threshold step-off (<= 30 mm and <= 5% grade)
  // over a positive horizontal run; steeper changes require a climb/step law.
  const mildStep = delta !== undefined && delta.y !== 0 &&
    Math.abs(delta.y) <= 0.03 && distance > 0 && Math.abs(delta.y) / distance <= 0.05;
  if (delta && (!Number.isFinite(distance) || (delta.y !== 0 && !mildStep) ||
      entry.rotation.x !== 0 || entry.rotation.z !== 0))
    unsupported("target", goal, "The destination must lie on the entered horizontal plane.");
  if (errors.length || !goal || !delta)
    return { success: false, value: null, errors };

  const aligned = (a: number) => (a -
    heading) % 360 === 0 ||
    Q.angle(entry.rotation, yaw(a)) === 0;
  if (allowStationary && !route.via?.length && distance === 0 && agreed === undefined &&
      (arrival === undefined ||
        aligned(arrival)) && (fixed === undefined ||
        aligned(fixed)))
    return { success: true, value: {
      entry: structuredClone(entry), exit: structuredClone(entry),
      seconds: 0, advance: 0, lift: 0, period: authored?.period ?? 1, footfalls: [],
    } };
  if (route.via?.length || distance === 0 || !aligned(V.heading(delta)) || (arrival !== undefined &&
    !aligned(arrival)) ||
      (fixed !== undefined && !aligned(fixed))) {
    if (authored)
      return motionFailure(owner, "service", null, "a measured path-facing gait",
        "Turning needs independent step times and a free heading.", ["props", "target"]);
    const points: IAutoMovieVector3[] = [];
    for (const station of route.via ?? []) {
      if (
        station.type !== "world" ||
        station.transform.position.y !== entry.position.y
      )
        return motionFailure(owner, "service", null, "level world waypoints",
          "Every intermediate station must be fixed on the same floor.", ["props", "via"]);
      points.push(station.transform.position);
    }
    points.push(goal);
    const spans: ITravelClock[] = [];
    let current = entry;
    let bearing = heading;
    function turn(to: number): void {
      const angle = ((to - bearing) % 360 + 540) % 360 - 180;
      // Khobkhun, Hollands & Richards (2022), foot yaw for a 90 degree turn.
      // Split larger turns so neither leg pivots under load. Each foot has
      // one swing per pair at the preferred dimensionless walking cadence.
      const pairs = Math.ceil(Math.abs(angle) / 74);
      const period = Math.sqrt(hip! / (Gravity.STANDARD * PREFERRED)) * LONGEST;
      for (let j = 0; j < pairs; ++j) {
        const exit = {
          position: { ...current.position },
          rotation: yaw(
            j + 1 === pairs ? to : bearing + angle * (j + 1) / pairs,
          ),
        };
        const lead = angle > 0 ? "right" : "left";
        spans.push({
          entry: current,
          exit,
          seconds: 2 * period,
          turn: angle / pairs,
          advance: 0,
          lift: hip! * LIFT,
          period,
          footfalls: [
            {
              side: lead,
              leave: period / 5,
              time: period,
              point: exit.position,
            },
            {
              side: lead === "right" ? "left" : "right",
              leave: period + period / 5,
              time: 2 * period,
              point: exit.position,
            },
          ],
        });
        current = exit;
      }
      bearing = to;
    }
    for (const point of points) {
      const offset = V.subtract(point, current.position);
      if (offset.x === 0 && offset.z === 0) continue;
      const direction = V.heading(offset);
      turn(fixed ?? direction);
      const length = Math.hypot(offset.x, offset.z);
      const together = fixed !== undefined && (direction - fixed) % 360 !== 0
        ? Q.rotateVector(
            Q.inverse(current.rotation),
            V.scale(offset, 1 / length),
          )
        : undefined;
      const result = straight(
        current,
        point,
        offset,
        length,
        route,
        measure,
        hip,
        fr,
        undefined,
        together,
        {
          ...(pelvisDrop !== undefined && { pelvisDrop }),
          ...(heels !== undefined && { heels }),
          ...(arms !== undefined && { arms }),
        },
      );
      if (!result.success) return result;
      spans.push(result.value);
      current = result.value.exit;
    }
    if (arrival !== undefined) turn(arrival);
    if (!spans.length)
      return motionFailure(owner, "range", 0, "a displacement or turn", "The route is stationary.");
    const footfalls: ITravelClock["footfalls"][number][] = [];
    let seconds = 0;
    for (const span of spans) {
      for (const step of span.footfalls) {
        const time = seconds + step.time, leave = seconds + step.leave;
        if (!(leave < time && time <= Number.MAX_VALUE))
          return motionFailure(owner, "timing", time, "distinct step times", "The path clock collapses.");
        const { leaveFraction: _lf, timeFraction: _tf, ...baseStep } = step;
        footfalls.push({ ...baseStep, leave, time });
      }
      seconds += span.seconds;
    }
    const combined: ITravelClock = {
      ...spans[0]!,
      entry: structuredClone(entry),
      exit: current,
      seconds,
      spans,
      footfalls,
    };
    if (agreed !== undefined) {
      const fastSpeed = Math.sqrt(WALK_LIMIT * Gravity.STANDARD * hip!);
      const scaleSpan = (
        span: ITravelClock,
        duration: number,
      ): ITravelClock | null => {
        const footfalls = span.footfalls.map((step) => ({
          ...step,
          leave: duration * (step.leave / span.seconds),
          time: step.time === span.seconds
            ? duration
            : duration * (step.time / span.seconds),
        }));
        if (
          !footfalls.every((step) => step.leave < step.time && 3 / (step.time - step.leave) <= Number.MAX_VALUE)
        )
          return null;
        return {
          ...span,
          footfalls,
          seconds: duration,
          period: duration * (span.period / span.seconds),
        };
      };
      const straightMin = spans.map((span) => {
        if (span.turn) return 0;
        const dist = V.horizontalDistance(
          span.entry.position,
          span.exit.position,
        );
        const stepCount = Math.max(1, span.footfalls.length - 1);
        const minPeriod = dist / stepCount / fastSpeed;
        return minPeriod * (span.seconds / span.period);
      });
      const minStraightTotal = straightMin.reduce((a, b) => a + b, 0);
      const hasTurns = spans.some((s) => !!s.turn);
      if (minStraightTotal > agreed || (hasTurns && minStraightTotal >= agreed))
        return motionFailure(owner, "timing", agreed, "an attainable walking duration",
          "The shared clock requires a speed beyond fast walking.");
      // Use proportional scaling when all straight spans stay within fast walking;
      // otherwise pin fast straight spans at their physical bound and fit turns in the remainder.
      const proportional = spans.every((span, idx) =>
        span.turn || agreed * (span.seconds / seconds) >= straightMin[idx]!);
      if (proportional) return scaleTravelClock(combined, agreed, true);
      const turnTotal = spans.reduce(
        (sum, s) => sum + (s.turn ? s.seconds : 0),
        0,
      );
      const turnBudget = agreed - minStraightTotal;
      const outSpans: ITravelClock[] = [];
      const outSteps: ITravelClock["footfalls"][number][] = [];
      let cursor = 0;
      for (let i = 0; i < spans.length; ++i) {
        const span = spans[i]!;
        const targetDur = span.turn
          ? turnBudget * (span.seconds / turnTotal)
          : straightMin[i]!;
        const end = i + 1 === spans.length ? agreed : cursor + targetDur;
        const scaled = scaleSpan(span, end - cursor);
        if (!scaled)
          return motionFailure(owner, "timing", agreed, "distinct swing boundaries",
            "The placed window cannot resolve the individual footfalls.");
        for (
          const { leaveFraction: _lf, timeFraction: _tf, ...step } of
          scaled.footfalls
        )
          outSteps.push({ ...step, leave: cursor + step.leave, time: step.time === scaled.seconds ? end : cursor + step.time });
        outSpans.push(scaled);
        cursor = end;
      }
      return {
        success: true,
        value: {
          ...outSpans[0]!,
          entry: structuredClone(entry),
          exit: current,
          seconds: agreed,
          spans: outSpans,
          footfalls: outSteps,
        },
      };
    }
    return { success: true, value: combined };
  }
  const extras = {
    ...(pelvisDrop !== undefined && { pelvisDrop }),
    ...(heels !== undefined && { heels }),
    ...(arms !== undefined && { arms }),
  };
  return straight(
    entry,
    goal,
    delta,
    distance,
    route,
    measure,
    hip,
    fr,
    agreed,
    undefined,
    extras,
    true,
  );
}

// In the sagittal plane the straight stance leg has radius R. With the
// trailing ankle lifted by the bearing height and its shin at the unloaded
// limit, the hip also lies on the thigh circle centred on the bent knee.
// The first intersection bounds half a flat-footed step.
function flatStep(thigh: number, shank: number) {
  const radius = thigh + shank;
  const x = shank * sine, y = shank * cosine + FOOT_BEARING;
  const projected = radius * shank + FOOT_BEARING * (y - FOOT_BEARING / 2);
  const half = radius *
    Math.sin(Math.atan2(x, y) - Math.acos(projected / (radius * Math.hypot(x, y))));
  const depth = Math.sqrt((radius - half) * (radius + half));
  // Available lift at rear offset s is sqrt(R²-s²) minus knee height
  // and sqrt(thigh²-(s-x)²). Its tangent at half bounds lift from below
  // throughout the return to vertical. The closing foot advances only half
  // as far as a passing foot. 4w²(1-w) <= w and peaks at 16/27.
  const slope = half / depth - (half - x) / (depth - y);
  return { length: 2 * half, lift: FOOT_BEARING + (16 / 27) * half * slope };
}

// In the sagittal plane, a crouched stance leg lowered by pelvisDrop places
// the knee at max loaded ankle dorsiflexion (39 deg). Bound the horizontal
// advance of the hip ahead of the planted ankle so ankle flexion stays in ROM.
function crouchStep(thigh: number, shank: number, pelvisDrop: number): number {
  const loaded = Rom.ANKLE_DORSIFLEXION.loaded * Math.PI / 180;
  const height = thigh + shank - pelvisDrop;
  const dy = height - shank * Math.cos(loaded);
  if (dy >= thigh) return Infinity;
  const half = shank * Math.sin(loaded) -
    Math.sqrt(Math.max(0, thigh * thigh - dy * dy));
  return half > 0 ? 2 * half : 0;
}

/**
 * How long both feet must bear before the first step of a walk or after its last.
 *
 * A resting body leaves its place only by moving the pressure off its middle,
 * back to the heels for the way ahead and onto the leaving foot for the way
 * across. Held there at r, the capture point leaves rest as r (e^(w t) - 1),
 * so the first single support, which needs it at s, comes after
 * ln(1 + s / r) / w. The steps to come give s. Ahead their pressure runs on by
 * one advance a beat, and starts under the middle of the sole in the middle of
 * the swing, which a stop leaves as a reserve. Across it alternates, and each counts q = e^(-w T) as much as the
 * one before it. A walk stops as it starts with time turned back, on the front
 * of the feet.
 *
 * @reference Englsberger, Ott and Albu-Schaeffer 2015, IEEE T-RO 31:355.
 */
function weightShift(
  hip: number, lever: number, middle: number, advance: number, count: number, period: number, swing: number,
): number {
  const frequency: number = Math.sqrt(Gravity.STANDARD / hip);
  const q: number = Math.exp(-frequency * period);
  const ahead: number = advance * ((1 -
    Math3.pow(q, count)) / (frequency *
    period) -
    swing / 2) +
    middle;
  return Math.log1p(Math.max(ahead / lever, (1 - q) / (1 + q))) / frequency;
}

function straight(
  entry: ITravelInput["entry"], goal: IAutoMovieVector3, delta: IAutoMovieVector3, distance: number,
  route: ITravelInput["part"]["props"], measure: ITravelInput["measure"], hip: number | undefined,
  fr: number | undefined, agreed?: number, together?: ITravelClock["together"],
  extras?: Pick<ITravelClock, "pelvisDrop" | "heels" | "arms">, whole = false,
): IAutoMovieResult<ITravelClock, Registry.IRelative<string>, null> {
  const owner = "motion.travel";
  const { steps: authored, stride = 1, pace } = route;
  const duty = pace?.duty;
  let count: number;
  // Seconds of both feet bearing beyond those the first step has of its own,
  // and those after the last contact.
  let shift = 0, rest = 0;
  const { heel: rear = 0, footLength = 0 } = measure ?? {};
  const back = rear - PRESSURE_INSIDE, front = BALL * footLength - rear;
  // A whole route straight ahead moves over its pressure. The parts of a turning
  // route, a way back or to the side and authored steps halt over every foothold.
  const continuous: boolean = whole && !authored && duty === undefined && back > 0 && front > 0 &&
    V.dot(delta, Q.rotateVector(entry.rotation, { x: 0, y: 0, z: 1 })) > 0;
  let steps = authored;
  let delayedLift = false;
  if (steps) count = Math.ceil(distance / steps.length);
  else {
    const speed = agreed === undefined || duty !== undefined
      ? Math.sqrt(fr! * Gravity.STANDARD * hip!)
      : distance / agreed;
    const froude = agreed === undefined || duty !== undefined
      ? fr!
      : speed * speed / (Gravity.STANDARD * hip!);
    // Grieve & Gear (1966). Fit a whole number of steps inside the reach limit.
    const length = stride *
      hip! *
      Math.min(LONGEST, 1.2 * Math.sqrt(Math.sqrt(froude)));
    count =
      Math.max(1, Math.round(distance / length), Math.ceil(distance / (stride * hip! * LONGEST)));
    if (agreed !== undefined && duty !== undefined) {
      // Cavagna et al. (1988): keep running near its natural spring-mass
      // step frequency by adding shorter steps rather than stretching flight.
      const naturalPeriod = length / speed;
      const minSteps = Math.ceil(agreed / naturalPeriod - 1 + 2 * duty) - 1;
      if (minSteps > count) count = minSteps;
    }
    let lift = hip! * (route.gait?.lift ?? LIFT);
    if (!(lift > FOOT_BEARING && Number.isFinite(lift)))
      return motionFailure(owner, "reach", lift, "lift above the sole bearing band",
        "The swing cannot separate the foot from the floor.", ["props", "gait", "lift"]);
    const { thigh, shank } = measure ?? {};
    if (thigh !== undefined || shank !== undefined) {
      const flat = flatStep(thigh!, shank!);
      if (
        !(thigh &&
        shank &&
        thigh > 0 &&
        shank > 0 &&
        flat.length > 0 &&
        flat.lift > FOOT_BEARING)
      )
        return motionFailure(owner, "reach", hip!, "measured legs with flat-foot clearance",
          "The trailing ankle cannot clear the floor within its unloaded range.", ["props", "steps"]);
      if (duty) {
        // The foot stays over its plant until the swing clears the sole
        // bearing band. Include that part of recovery in the reach bound.
        const wait = travelBearingWait(lift);
        const bound = duty + 2 * (1 - duty) * wait;
        count =
          Math.max(count, Math.ceil(distance * (2 * bound) / flat.length));
      } else {
        // A heel that rises about its ball frees the trailing ankle, so the hip
        // bounds the step. The pelvis lies half a step ahead of the trailing
        // foot when the other lands and moves on until the trailing foot leaves.
        const rolling = continuous && !extras?.pelvisDrop;
        const longest = rolling
          ? hip! * TRAILING / (1.5 - (route.gait?.swing ?? 0.8))
          : flat.length;
        count =
          Math.max(count, Math.ceil(distance / Math.max(longest, flat.length)));
        if (extras?.pelvisDrop && extras.pelvisDrop > 0) {
          const crouchLen = crouchStep(thigh!, shank!, extras.pelvisDrop);
          if (crouchLen > 0 && crouchLen < Infinity)
            count = Math.max(count, Math.ceil(distance / crouchLen));
        }
        if (route.gait?.lift !== undefined && lift > flat.lift)
          return motionFailure(owner, "reach", lift, "lift within the available ankle range",
            "The prescribed lift exceeds the trailing ankle clearance.", ["props", "gait", "lift"]);
        lift = Math.min(lift, flat.lift);
        delayedLift = true;
      }
    }
    let period = agreed === undefined
      ? distance / count / speed
      : duty !== undefined
        ? agreed / (count + 2 * duty)
        : agreed / (count + 1);
    if (
      agreed !== undefined &&
      duty === undefined &&
      distance / count / period > Math.sqrt(WALK_LIMIT * Gravity.STANDARD * hip!)
    )
      return motionFailure(owner, "timing", agreed, "an attainable walking duration",
        "The shared clock requires a speed beyond fast walking.");
    const swing = route.gait?.swing ?? 0.8;
    if (continuous) {
      const middle = (front - back) / 2;
      const starting = (beat: number): number =>
        Math.max(
          0,
          weightShift(hip!, back, middle, distance / count, count, beat, swing) - (1 - swing) * beat,
        );
      const stopping = (beat: number): number => weightShift(
        hip!,
        front,
        0,
        distance / count,
        count,
        beat,
        swing,
      );
      if (agreed !== undefined) {
        // The shift comes out of the agreed time, as far as the fastest walk leaves any.
        const fastest = distance /
          count /
          Math.sqrt(WALK_LIMIT * Gravity.STANDARD * hip!);
        const over = (beat: number): number => starting(beat) + stopping(beat) + (count +
          1) * beat -
          agreed;
        if (over(period) > 0) {
          period = over(fastest) >= 0 ? fastest
            : Math3.bracketedCrossing({ f: over, past: (value) => value >= 0, low: fastest, high: period, tolerance: 1e-9 }).low;
        }
      }
      shift = starting(period);
      rest = stopping(period);
      if (agreed !== undefined) {
        const share = (agreed - (count + 1) * period) / (shift + rest);
        shift *= share;
        rest *= share;
      }
    }
    steps =
      { length, period, swing, lift, lead: together && together.x > 0 ? "left" : "right" };
  }
  const advance: number = distance / count;
  const contacts = together ? count * 2 : count + 1;
  const seconds: number = agreed ??
    shift + (contacts -
    (duty ? 1 - 2 * duty : 0)) * steps.period + rest;
  // The closing contact occupies one more array element.
  if (
    !(count > 0 &&
    contacts < 0x1_0000_0000 &&
    advance > 0 &&
    seconds <= Number.MAX_VALUE)
  )
    return motionFailure(owner, "range", count, "a representable list of steps and closing time",
      "The route exceeds the step or time range.", ["props", "steps"]);
  const footfalls: ITravelClock["footfalls"][number][] = [];
  // Keep an exact subdivision when double support occupies one beat.
  const divisions = Math.round(1 / (1 - steps.swing));
  const even: boolean = !duty && !continuous;
  const subdivided = even &&
    Number.isSafeInteger(divisions * contacts) &&
    1 - 1 / divisions === steps.swing;
  // Stations count in steps of full length.
  const stations: number = continuous && count > 1
    ? count - 1 + CLOSING
    : count;
  let side: AutoMovieHumanSide = steps.lead;
  for (let i = 0; i < contacts; ++i) {
    const start: number = shift + i * steps.period;
    const timeFraction: readonly [number, number] | undefined = even
      ? [i + 1, contacts]
      : undefined;
    const leaveFraction: readonly [number, number] | undefined = subdivided
      ? [divisions * i + 1, divisions * contacts]
      : even && steps.swing === 1
        ? [i, contacts]
        : undefined;
    const time: number = i + 1 === contacts
      ? seconds - rest
      : agreed !== undefined && timeFraction
        ? seconds * timeFraction[0] / timeFraction[1]
        : shift + (i + 1) * steps.period;
    const leave: number = duty
      ? i === 0
        ? 0
        : (i - 1 + 2 * duty) * steps.period
      : agreed !== undefined && leaveFraction
        ? seconds * leaveFraction[0] / leaveFraction[1]
        : start + (1 - steps.swing) * steps.period;
    const apex: number = leave + (time - leave) / 2;
    if (!(leave < apex && apex < time && (duty ||
      steps.swing === 1 ||
      leave > start) &&
        3 / (time - leave) <= Number.MAX_VALUE))
      return motionFailure(owner, "timing", i, "separate support and swing boundaries",
        "The step clock cannot distinguish the authored phases.", ["props", "steps", "swing"]);
    const station = together ? Math.floor(i / 2) + 1 : i + 1;
    const flat: IAutoMovieVector3 = station >= count
      ? V.copy(goal)
      : V.addScaled(
          entry.position,
          { x: delta.x, y: 0, z: delta.z },
          station / stations,
        );
    const point: IAutoMovieVector3 = { x: flat.x, y: goal.y, z: flat.z };
    footfalls.push({
      leave,
      time,
      side,
      point,
      ...(leaveFraction ? { leaveFraction } : {}),
      ...(timeFraction ? { timeFraction } : {}),
    });
    side = side === "left" ? "right" : "left";
  }
  return {
    success: true,
    value: {
      entry: structuredClone(entry),
      exit: { position: V.copy(goal), rotation: Q.copy(entry.rotation) },
      armSwing: route.armSwing ?? (authored ? 0 : 1),
      elbows: route.elbows ?? 0,
      ...(extras?.pelvisDrop !== undefined && { pelvisDrop: extras.pelvisDrop }),
      ...(extras?.heels !== undefined && { heels: extras.heels }),
      ...(extras?.arms !== undefined && { arms: extras.arms }),
      ...(duty && { duty }),
      ...(together && { together }),
      ...(continuous && { continuous }),
      seconds,
      period: steps.period,
      lift: steps.lift,
      advance,
      footfalls,
      ...(delayedLift && { delayedLift }),
    },
  };
}
