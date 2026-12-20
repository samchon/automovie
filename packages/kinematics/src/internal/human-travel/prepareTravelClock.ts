import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryHumanoidRomOperations as Rom,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { FOOT_BEARING } from "../human-support/FOOT_BEARING";
import { motionFailure } from "../motion/motionFailure";
import { motionFinding } from "../motion/motionFinding";
import type { ITravelClock } from "./ITravelClock";
import type { ITravelInput } from "./ITravelInput";

// Murtagh et al. (2021) slow and fast walking speeds normalized to a 0.93 m
// leg. Preferred walking uses Fr = 0.25 (PMID 21653821).
const FROUDE = {
  slow: 0.82 ** 2 / (Gravity.STANDARD * 0.93),
  normal: 0.25,
  fast: 1.72 ** 2 / (Gravity.STANDARD * 0.93),
};
// Perry & Burnfield sagittal excursions and Winter segment proportions.
const LONGEST = Math.sin(28 * Math.PI / 180) + Math.sin(20 * Math.PI / 180);
const LIFT = ((0.53 - 0.285) * (1 - Math.cos(20 * Math.PI / 180)) +
  (0.285 - 0.039) * (1 - Math.cos(Math.PI / 8))) / 0.53;

const angle = Rom.ANKLE_DORSIFLEXION.unloaded * Math.PI / 180;
const sine = Math.sin(angle), cosine = Math.cos(angle);

// In the sagittal plane the straight stance leg has radius R. With the
// trailing ankle lifted by the bearing height and its shin at the unloaded
// limit, the hip also lies on the thigh circle centred on the bent knee.
// The first intersection bounds half a flat-footed step.
function flatStep(thigh: number, shank: number) {
  const radius = thigh + shank;
  const x = shank * sine, y = shank * cosine + FOOT_BEARING;
  const projected = radius * shank + FOOT_BEARING * (y - FOOT_BEARING / 2);
  const half = radius * Math.sin(Math.atan2(x, y) - Math.acos(projected / (radius * Math.hypot(x, y))));
  const depth = Math.sqrt((radius - half) * (radius + half));
  // Available lift at rear offset s is sqrt(R²-s²) minus knee height
  // and sqrt(thigh²-(s-x)²). Its tangent at half bounds lift from below
  // throughout the return to vertical. The closing foot advances only half
  // as far as a passing foot. 4w²(1-w) <= w and peaks at 16/27.
  const slope = half / depth - (half - x) / (depth - y);
  return { length: 2 * half, lift: FOOT_BEARING + (16 / 27) * half * slope };
}

// IHMC 4d2cfccb, simplePlanners/TurnWalkTurnPlanner.java:144-153,
// 169-223,330-352 and TurnWalkTurnPlannerTest.java:57-68,124-135.
// Use the straight portion and square-up. Explicit steps bypass body scaling.
export function prepareTravelClock(
  { part, entry, measure, seconds: agreed }: ITravelInput,
): IAutoMovieResult<ITravelClock, Registry.IRelative<string>, null> {
  const route: ITravelInput["part"]["props"] = part.props;
  const { steps: authored, target, facing, arrivalFacing, pace = "normal", stride = 1 } = route;
  const hip = authored ? undefined : measure?.hipHeight;
  const errors: Registry.IRelative<string>[] = [];
  const owner: string = "motion.travel";
  function unsupported(key: string, value: unknown, reason: string): void {
    errors.push(motionFinding(owner, "service", ["props", key],
      typeof value === "string" || typeof value === "boolean" || typeof value === "number" ? value : null,
      "a straight level walk from rest with regular steps", reason,
      "Supply regular steps or a measured walking pace."));
  }
  const fr = pace === "normal" || pace === "slow" || pace === "fast" ? FROUDE[pace] : undefined;
  if (agreed !== undefined && (authored || route.pace !== undefined || !(agreed > 0 && Number.isFinite(agreed))))
    return motionFailure(owner, "timing", agreed, "one positive walking duration",
      "Shared timing requires an unpaced route without an independent step clock.");
  if (!authored) {
    if (!(hip && hip > 0 && Number.isFinite(hip)))
      unsupported("steps", null, "A walking pace requires a positive measured hip height.");
    if (fr === undefined)
      unsupported("pace", pace, "This pace needs a separate gait law.");
    if (!(stride >= 0.6 && stride <= 1.3))
      unsupported("stride", stride, "The stride is outside the walking domain.");
    for (const key of ["station", "cadence"] as const)
      if (route[key] !== undefined) unsupported(key, route[key], "This control needs a separate step law.");
  } else {
    for (const field of ["length", "period", "swing", "lift"] as const) {
      const value: number = authored[field];
      if (!(value > 0 && value <= (field === "swing" ? 1 : Number.MAX_VALUE)))
        errors.push(motionFinding(owner, "range", ["props", "steps", field], value,
          field === "swing" ? "a fraction in (0, 1]" : "a positive finite value",
          "The step dimension is outside the walking domain.", "Correct the step " + field + "."));
    }
    for (const key of ["pace", "stride", "station", "cadence"] as const)
      if (route[key] !== undefined) unsupported(key, route[key], "This control competes with the step plan.");
  }
  for (const key of ["gap", "delay", "load", "avoid", "within", "manner", "on", "pass"] as const)
    if (route[key] !== undefined) unsupported(key, route[key], "This route needs an additional movement law.");
  if (route.track) unsupported("track", route.track, "The destination must be stationary.");
  if (route.via?.length) unsupported("via", route.via, "Intermediate waypoints require a path plan.");
  if (route.gait && Object.values(route.gait).some((item) => item !== undefined))
    unsupported("gait", route.gait, "A styled gait cannot be combined with the regular step plan.");
  if (route.armSwing !== undefined && route.armSwing !== 0)
    unsupported("armSwing", route.armSwing, "The step plan does not prescribe an arm swing.");
  if (route.elbows !== undefined && route.elbows !== 0)
    unsupported("elbows", route.elbows, "An elbow pose requires a separate arm law.");

  let goal: IAutoMovieVector3 | undefined;
  const yaw: (degrees: number) => typeof entry.rotation = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const heading: number = V.heading(Q.rotateVector(entry.rotation, { x: 0, y: 0, z: 1 }));
  function aligned(degrees: number): boolean {
    return (degrees - heading) % 360 === 0 || Q.angle(entry.rotation, yaw(degrees)) === 0;
  }
  if ("type" in target && target.type === "world") {
    goal = target.transform.position;
    if (arrivalFacing === undefined && Q.angle(entry.rotation, target.transform.rotation) !== 0)
      unsupported("target", target.transform.rotation, "The target requires a turn at arrival.");
  } else if ("kind" in target && target.kind === "point" && !target.normal && arrivalFacing !== undefined) {
    if (target.frame === "world") goal = target.at;
    else if (target.frame === "performer") goal = Rigid.preparePoint(entry)(target.at);
    else if (measure?.stature !== undefined) goal = Rigid.preparePoint(entry)(V.scale(target.at, measure.stature));
    else unsupported("target", target.frame, "A stature-relative point requires the measured body.");
  } else unsupported("target", target, "The walk needs a fixed floor frame or an oriented route to a point.");
  if (typeof facing === "object" &&
      (facing.type !== "yaw" || facing.keys?.length || !aligned(facing.yaw)))
    unsupported("facing", facing, "The chest must face along the straight route.");
  if (typeof arrivalFacing === "object" && (arrivalFacing.keys?.length || !aligned(arrivalFacing.yaw)))
    unsupported("arrivalFacing", arrivalFacing, "The arrival must preserve the walking heading.");
  const delta: IAutoMovieVector3 | undefined = goal && V.subtract(goal, entry.position);
  const distance: number = delta ? Math.hypot(delta.x, delta.z) : 0;
  if (delta && (!(distance > 0 && distance <= Number.MAX_VALUE) || delta.y !== 0 ||
      entry.rotation.x !== 0 || entry.rotation.z !== 0 || !aligned(V.heading(delta))))
    unsupported("target", goal, "The destination must lie ahead on the entered horizontal plane.");
  if (errors.length || !goal || !delta) return { success: false, value: null, errors };

  let count: number;
  let steps = authored;
  let delayedLift = false;
  if (steps) count = Math.ceil(distance / steps.length);
  else {
    const speed = agreed === undefined ? Math.sqrt(fr! * Gravity.STANDARD * hip!) : distance / agreed;
    const froude = agreed === undefined ? fr! : speed * speed / (Gravity.STANDARD * hip!);
    // Grieve & Gear (1966). Fit a whole number of steps inside the reach limit.
    const length = stride * hip! * Math.min(LONGEST, 1.2 * Math.sqrt(Math.sqrt(froude)));
    count = Math.max(1, Math.round(distance / length), Math.ceil(distance / (stride * hip! * LONGEST)));
    let lift = hip! * LIFT;
    const { thigh, shank } = measure ?? {};
    if (thigh !== undefined || shank !== undefined) {
      const flat = flatStep(thigh!, shank!);
      if (!(thigh && shank && thigh > 0 && shank > 0 && flat.length > 0 && flat.lift > FOOT_BEARING))
        return motionFailure(owner, "reach", hip!, "measured legs with flat-foot clearance",
          "The trailing ankle cannot clear the floor within its unloaded range.", ["props", "steps"]);
      count = Math.max(count, Math.ceil(distance / flat.length));
      lift = Math.min(lift, flat.lift);
      delayedLift = true;
    }
    const period = agreed === undefined ? distance / count / speed : agreed / (count + 1);
    if (agreed !== undefined && distance / count / period > Math.sqrt(FROUDE.fast * Gravity.STANDARD * hip!))
      return motionFailure(owner, "timing", agreed, "an attainable walking duration",
        "The shared clock requires a speed beyond fast walking.");
    steps = { length, period, swing: 0.8, lift, lead: "right" };
  }
  const advance: number = distance / count;
  const seconds: number = agreed ?? (count + 1) * steps.period;
  // The closing contact occupies one more array element.
  if (!(count > 0 && count + 1 < 0x1_0000_0000 && advance > 0 && seconds <= Number.MAX_VALUE))
    return motionFailure(owner, "range", count, "a representable list of steps and closing time",
      "The route exceeds the step or time range.", ["props", "steps"]);
  const footfalls: ITravelClock["footfalls"][number][] = [];
  let side: AutoMovieHumanSide = steps.lead;
  for (let i = 0; i <= count; ++i) {
    const start: number = i * steps.period;
    const time: number = i === count ? seconds : (i + 1) * steps.period;
    const leave: number = start + (1 - steps.swing) * steps.period;
    const apex: number = leave + (time - leave) / 2;
    if (!(leave < apex && apex < time && (steps.swing === 1 || leave > start) &&
        3 / (time - leave) <= Number.MAX_VALUE))
      return motionFailure(owner, "timing", i, "separate support and swing boundaries",
        "The step clock cannot distinguish the authored phases.", ["props", "steps", "swing"]);
    const point: IAutoMovieVector3 = i + 1 >= count ? V.copy(goal)
      : V.addScaled(entry.position, delta, (i + 1) / count);
    footfalls.push({ leave, time, side, point });
    side = side === "left" ? "right" : "left";
  }
  return { success: true, value: {
    entry: structuredClone(entry), exit: { position: V.copy(goal), rotation: Q.copy(entry.rotation) },
    seconds, period: steps.period, lift: steps.lift, advance, footfalls, ...(delayedLift && { delayedLift }),
  } };
}
