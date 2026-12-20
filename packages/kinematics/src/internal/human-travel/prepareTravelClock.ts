import {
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

import { motionFailure } from "../motion/motionFailure";
import { motionFinding } from "../motion/motionFinding";
import type { ITravelClock } from "./ITravelClock";
import type { ITravelInput } from "./ITravelInput";

// IHMC 4d2cfccb, simplePlanners/TurnWalkTurnPlanner.java:144-153,
// 169-223,330-352 and TurnWalkTurnPlannerTest.java:57-68,124-135.
// Use only the straight portion and square-up. The route supplies all
// step parameters. Its named instants are placed by the action clock.
export function prepareTravelClock(
  { part, entry, measure }: ITravelInput,
): IAutoMovieResult<ITravelClock, Registry.IRelative<string>, null> {
  const route: ITravelInput["part"]["props"] = part.props;
  const { steps, target, facing, arrivalFacing } = route;
  const errors: Registry.IRelative<string>[] = [];
  const owner: string = "motion.travel";
  function unsupported(key: string, value: unknown, reason: string): void {
    errors.push(motionFinding(owner, "service", ["props", key],
      typeof value === "string" || typeof value === "boolean" || typeof value === "number" ? value : null,
      "a straight level walk from rest with one explicit step plan", reason,
      "Supply the regular steps alone or choose a supported route."));
  }
  if (!steps) unsupported("steps", null, "A pace alone supplies no measured footfall clock or swing path.");
  else {
    for (const field of ["length", "period", "swing", "lift"] as const) {
      const value: number = steps[field];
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
    else if (measure) goal = Rigid.preparePoint(entry)(V.scale(target.at, measure.stature));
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
  if (errors.length || !steps || !goal || !delta) return { success: false, value: null, errors };

  const count: number = Math.ceil(distance / steps.length);
  const advance: number = distance / count;
  const seconds: number = (count + 1) * steps.period;
  // The closing contact occupies one more array element.
  if (!(count > 0 && count + 1 < 0x1_0000_0000 && advance > 0 && seconds <= Number.MAX_VALUE))
    return motionFailure(owner, "range", count, "a representable list of steps and closing time",
      "The route exceeds the step or time range.", ["props", "steps"]);
  const footfalls: ITravelClock["footfalls"][number][] = [];
  let side: AutoMovieHumanSide = steps.lead;
  for (let i = 0; i <= count; ++i) {
    const start: number = i * steps.period;
    const time: number = (i + 1) * steps.period;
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
    seconds, period: steps.period, lift: steps.lift, advance, footfalls,
  } };
}
