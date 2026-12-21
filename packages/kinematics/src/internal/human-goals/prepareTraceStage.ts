import {
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanReachGoalStage,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareRigidPath } from "../human-custody/prepareRigidPath";
import { motionFailure } from "../motion/motionFailure";
import { shaftOpening } from "../human-held-reach/shaftOpening";
import { goalFrame } from "./goalFrame";
import type { IGoalContext } from "./IGoalContext";
import type { IHandStage } from "./IHandStage";
import type { MeetingFrames } from "./MeetingFrames";
import { prepareHandStage } from "./prepareHandStage";

type Stage = Extract<IHumanAction.Part, { type: "reachArm" }>["props"]["stages"][number];

/** Bind a periodic wrist path once, independent of its cycle count. */
export function prepareTraceStage(
  context: IGoalContext,
  meetings: MeetingFrames,
  row: Reader.IAction,
  side: AutoMovieHumanSide,
  stage: Extract<Stage, { type: "trace" | "stroke" }>,
  start: number,
  end: number,
  departure: number,
  previous: Frame | undefined,
  pointing: boolean,
  owner: Reader.ISubject,
  setup?: IAutoMovieMotionHumanReachGoalStage<string>,
): IAutoMovieResult<IHandStage, IAutoMovieCompilerFinding, null> {
  const trace = stage.type === "trace" ? stage : stage.stroke;
  const unsupported = () => motionFailure("motion.reach", "service", stage.type,
    "a bound circular, turning or returning stroke", "The stroke requires a different path or contact law.",
    [row.action, side, stage.start]);
  if ((trace.type === "twist" || trace.type === "pivot") && stage.type === "stroke") {
    if (!setup || setup.goal.effector.type !== "held" || stage.envelope === "sine2" ||
        (stage.effector && JSON.stringify(stage.effector) !== JSON.stringify(setup.goal.effector)) ||
        (trace.type === "pivot" ? trace.about !== "wrist" ||
          JSON.stringify(trace.goal) !== JSON.stringify(setup.goal.target)
          : JSON.stringify(trace.effector) !== JSON.stringify(setup.goal.effector))) return unsupported();
    const { count } = stage;
    if (start < end && Number.isSafeInteger(count) && count > 0 && Math.abs(trace.angle) !== Infinity) {
      // Valid twist/pivot traversal.
    } else return motionFailure("motion.reach", "range", count, "positive cycles, duration and a finite angle",
      "The tool stroke has no finite traversal.", [row.action, side, stage.start]);
    const bound = prepareHandStage(context, meetings, row, side, setup, start, end, departure, previous, pointing,
      undefined, undefined, undefined, undefined, undefined, trace.type === "twist" ? trace.angle : undefined);
    if (!bound.success) return bound;
    const { fixed, material } = bound.value;
    if (!fixed || !material) return unsupported();
    // AutoMovie c86e551ac2^ repeat-placement/prepareStrokeRead. Rotate
    // the entire rigid grip, preserving either the working point or wrist.
    const face = Rigid.prepareCompose(fixed)(material);
    const twist = trace.type === "twist";
    const normal = Q.rotateVector(face.rotation, { x: 0, y: 1, z: 0 });
    const offset = V.subtract(fixed.position, face.position);
    const axis = twist ? normal : V.cross(offset, normal);
    if (V.length(axis) <= 0) return unsupported();
    const turn = Q.prepareAxisAngle(V.normalize(axis));
    const { share } = Sampling.prepareMinimumJerk();
    const at = ({ filmSecond: t }: Reader.IInstant): ReturnType<IHandStage["wrist"]> => {
      const phase = t <= start || t >= end ? 0 : (((t - start) / (end - start)) * count) % 1;
      if (phase === 0) return { success: true, value: fixed };
      const rotation = turn(trace.angle * share(2 * Math.min(phase, 1 - phase)));
      return { success: true, value: {
        position: twist ? V.add(face.position, Q.rotateVector(rotation, offset)) : fixed.position,
        rotation: Q.multiply(rotation, fixed.rotation),
      } };
    };
    const decisive = [start, start + (end - start) / (2 * count), end];
    return { success: true, value: { ...bound.value, fixed: undefined, decisive, wrist: at, independent: at } };
  }
  if (trace.type === "between" && stage.type === "stroke") {
    const { from, to } = trace;
    const { count } = stage;
    if (stage.envelope === "sine2" || JSON.stringify(from.effector) !== JSON.stringify(to.effector) ||
        (stage.effector && JSON.stringify(stage.effector) !== JSON.stringify(from.effector))) return unsupported();
    if (start < end && Number.isSafeInteger(count) && count > 0) {
      // Valid round-trip traversal.
    } else return motionFailure("motion.reach", "range", count, "positive cycles and duration",
      "The round trip has no finite traversal.", [row.action, side, stage.start]);
    const bind = (goal: typeof from) => prepareHandStage(context, meetings, row, side, {
      type: "goal", start: stage.start, end: stage.end, goal,
    }, start, end, departure, previous, pointing);
    const a = bind(from);
    if (!a.success) return a;
    const b = bind(to);
    if (!b.success) return b;
    if (!a.value.fixed || !b.value.fixed) {
      if (from.effector.type !== "hand") return unsupported();
      // Both endpoints follow the same sampled body. Never freeze the
      // shoulder at entry or replay intervening cycles on a seek.
      const { share } = Sampling.prepareMinimumJerk();
      const decisive = [start, start + (end - start) / (2 * count), end];
      return { success: true, value: {
        ...a.value, fixed: undefined, independent: undefined, decisive,
        wrist(instant, actor) {
          const t = instant.filmSecond;
          const phase = t <= start || t >= end ? 0 : (((t - start) / (end - start)) * count) % 1;
          if (phase === 0.5) return b.value.wrist(instant, actor);
          const first = a.value.wrist(instant, actor);
          if (!first.success || phase === 0) return first;
          const last = b.value.wrist(instant, actor);
          if (!last.success) return last;
          const u = share(2 * Math.min(phase, 1 - phase));
          return { success: true, value: {
            position: V.prepareLerp(first.value.position, last.value.position)(u),
            rotation: Q.prepareSlerp(first.value.rotation, last.value.rotation)(u),
          } };
        },
      } };
    }
    const path = prepareRigidPath([{ time: 0, pose: a.value.fixed }, { time: 1, pose: b.value.fixed }])!;
    const at = ({ filmSecond: t }: Reader.IInstant): ReturnType<IHandStage["wrist"]> => {
      const phase = t <= start || t >= end ? 0 : (((t - start) / (end - start)) * count) % 1;
      return { success: true, value: path(2 * Math.min(phase, 1 - phase)) };
    };
    const decisive = [start, start + (end - start) / (2 * count), end];
    return { success: true, value: { ...a.value, fixed: undefined, decisive, wrist: at, independent: at } };
  }
  if (trace.type === "trace" && trace.path.type === "rebound" && stage.type === "trace" && trace.effector) {
    const { frame, effector, path } = trace;
    const align = stage.align ?? "frame";
    if (stage.contact || setup) return unsupported();
    let source = frame;
    while (source.type === "offset") source = source.of;
    if (source.type !== "world" && source.type !== "link" && source.type !== "root" && !(source.type === "site" && source.entity &&
        context.declarations.get(source.entity)?.fixed && !context.props.drives?.has(source.entity))) return unsupported();
    const { size, rise, from, points } = path;
    if (start < end && size > 0 && size !== Infinity && rise >= 0 && rise !== Infinity && points.length > 0) {
      // Valid rebound geometry.
    } else return motionFailure("motion.reach", "range", size, "positive size, nonnegative rise and beat points",
      "The rebound trace has no finite geometry.", [row.action, side, stage.start]);
    const instantMap = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
    const names = stage.times;
    if (!names || names.length !== points.length + 1)
      return motionFailure("motion.reach", "timing", stage.start, "one instant per rebound waypoint",
        "The rebound trace instants do not match its waypoints.", [row.action, side, stage.start]);
    const knots: number[] = [];
    for (const name of names) {
      const time = instantMap.get(name);
      if (time === undefined || (knots.length > 0 && time <= knots[knots.length - 1]!))
        return motionFailure("motion.reach", "timing", name, "strictly increasing rebound instants",
          "A rebound instant is missing or out of order.", [row.action, side, name]);
      knots.push(time);
    }
    if (knots[0] !== start || knots.at(-1) !== end)
      return motionFailure("motion.reach", "timing", stage.start, "rebound instants matching stage bounds",
        "The rebound trace endpoints disagree with the stage span.", [row.action, side, stage.start]);
    const center = goalFrame(context, frame, { filmSecond: row.entry }, owner);
    if (!center.success) return center;
    const toWorld = Rigid.preparePoint(center.value);
    const waypoints = [from, ...points].map((pt) => toWorld({ x: pt.x * size, y: pt.y * size, z: pt.z * size }));
    const up = Q.rotateVector(center.value.rotation, { x: 0, y: 1, z: 0 });
    const bound = prepareHandStage(context, meetings, row, side, {
      type: "goal", start: stage.start, end: stage.end,
      goal: { effector, align, target: { type: "world", transform: { position: waypoints[0]!, rotation: center.value.rotation } } },
    }, start, end, departure, previous, pointing);
    if (!bound.success) return bound;
    // ReachTraceStage inherits frame alignment for a standalone effector.
    // Keep the bound attitude. The limb fit rejects unreachable frames.
    const origin = bound.value.fixed;
    if (!origin) return unsupported();
    const { share } = Sampling.prepareMinimumJerk();
    const at = ({ filmSecond: t }: Reader.IInstant): ReturnType<IHandStage["wrist"]> => {
      if (t <= knots[0]!) return { success: true, value: origin };
      const lastIdx = knots.length - 1;
      if (t >= knots[lastIdx]!) {
        return { success: true, value: {
          position: V.add(origin.position, V.subtract(waypoints[lastIdx]!, waypoints[0]!)),
          rotation: origin.rotation,
        } };
      }
      let k = 0;
      while (k + 1 < lastIdx && t > knots[k + 1]!) ++k;
      const u = (t - knots[k]!) / (knots[k + 1]! - knots[k]!);
      let point = V.prepareLerp(waypoints[k]!, waypoints[k + 1]!)(share(u));
      if (k > 0 && rise > 0) {
        // humanTracePathPoints at c86e551ac2^ places the crest halfway between beats.
        const arch = share(2 * Math.min(u, 1 - u));
        point = V.addScaled(point, up, rise * size * arch);
      }
      return { success: true, value: {
        position: V.add(origin.position, V.subtract(point, waypoints[0]!)),
        rotation: origin.rotation,
      } };
    };
    const decisive: number[] = [];
    for (let k = 0; k < knots.length; ++k) {
      decisive.push(knots[k]!);
      if (k > 0 && rise > 0 && k + 1 < knots.length) {
        decisive.push((knots[k]! + knots[k + 1]!) / 2);
      }
    }
    return { success: true, value: { ...bound.value, fixed: undefined, decisive, wrist: at, independent: at } };
  }
  if (trace.type !== "trace" || trace.path.type !== "circle" || !trace.effector) return unsupported();
  const { frame, effector, path } = trace;
  const align = stage.type === "trace" ? stage.align ?? "frame" : setup?.goal.align ?? "frame";
  const contact = stage.type === "trace" ? stage.contact : undefined;
  if (stage.type === "trace" ? stage.times : (stage.envelope === "sine2" ||
      (stage.effector && JSON.stringify(stage.effector) !== JSON.stringify(effector)))) return unsupported();
  if (setup && (JSON.stringify(setup.goal.target) !== JSON.stringify(frame) ||
      JSON.stringify(setup.goal.effector) !== JSON.stringify(effector) ||
      setup.goal.track || setup.goal.delay !== undefined)) return unsupported();
  if (contact && (contact.type !== "slab" || align !== "contact" || contact.turn || contact.bias !== undefined ||
      contact.normal.x !== 0 || contact.normal.y !== -1 || contact.normal.z !== 0 ||
      JSON.stringify(contact.of) !== JSON.stringify(frame))) return unsupported();
  let source = frame;
  while (source.type === "offset") source = source.of;
  if (source.type !== "world" && !(source.type === "site" && source.entity &&
      context.declarations.get(source.entity)?.fixed && !context.props.drives?.has(source.entity))) return unsupported();
  const { radius, turns = 1 } = path;
  const count = stage.type === "stroke" ? stage.count : 1;
  if (typeof radius !== "number" || typeof turns !== "number") return unsupported();
  if (start < end && radius > 0 && turns >= 1 && Number.isSafeInteger(turns) &&
      count >= 1 && Number.isSafeInteger(count) && Number.isSafeInteger(count * turns)) {
    // Valid circular traversal.
  } else return motionFailure("motion.reach", "range", radius, "positive radius, span and whole turns",
    "The circle has no valid traversal.", [row.action, side, stage.start]);
  const instant = { filmSecond: row.entry };
  const center = goalFrame(context, frame, instant, owner);
  if (!center.success) return center;
  const local = Rigid.prepareRelative(center.value)(owner.root).position;
  if (typeof path.start !== "number" && local.x === 0 && local.z === 0)
    return motionFailure("motion.reach", "reference", stage.start,
      "a finite start angle or a unique nearest point", "The circle has no defined start.", [row.action, side]);
  const angle = typeof path.start === "number" ? path.start * (Math.PI / 180) : Math.atan2(local.z, local.x);
  if (Math.abs(angle) === Infinity) return motionFailure("motion.reach", "reference", stage.start,
    "a finite start angle or a unique nearest point", "The circle has no defined start.", [row.action, side]);
  // The offset describes the working point and orientation in the path
  // frame. Bind it once at the centre. Only the path frame turns the radii.
  let clearance: Extract<ReturnType<typeof shaftOpening>, { status: "admitted" }> | undefined;
  if (path.opening) {
    const { entity } = path.opening;
    if (effector.type !== "held" || setup?.goal.offset || !entity || !context.declarations.get(entity)?.fixed ||
        context.props.drives?.has(entity)) return unsupported();
    const rim = goalFrame(context, path.opening, instant, owner);
    if (!rim.success) return rim;
    const opening = shaftOpening(context.props, effector, path.opening, center.value, rim.value, radius);
    if (opening.status === "missingEvidence")
      return motionFailure("motion.reach", "reference", opening.target,
        "a measured shaft and parallel opening", opening.reason, [row.action, side, stage.start],
        { termination: "missingEvidence", witness: { filmSecond: start, task: `shaftOpening:${path.opening.site}` } });
    if (opening.status === "infeasible")
      return motionFailure("motion.reach", "range", opening.availableMetres,
        "an opening with positive radial clearance for the swept shaft and circle",
        opening.reason, [row.action, side, stage.start],
        {
          termination: "infeasible",
          witness: {
            filmSecond: start,
            task: `shaftOpening:${path.opening.site}`,
            measured: opening.availableMetres,
            bound: 0,
            unit: "m",
            signedSlack: opening.availableMetres,
          },
        });
    clearance = opening;
  }
  // Use the coupled solver's admitted opening inclination when pre-solved
  // during grip selection, otherwise the midpoint of the admissible interval.
  const solvedInclination = clearance ? context.solvedSpins?.get(stage) : undefined;
  const inclinationDeg = clearance
    ? (solvedInclination !== undefined
      ? Math.max(clearance.minInclinationDeg, Math.min(clearance.maxInclinationDeg, solvedInclination))
      : (clearance.minInclinationDeg + clearance.maxInclinationDeg) / 2)
    : undefined;
  const offset = clearance && inclinationDeg !== undefined
    ? clearance.offsetAt(inclinationDeg)
    : setup?.goal.offset;
  const normal = offset && effector.type === "held" && effector.axis && !effector.axis.edge &&
    Q.rotateVector(offset.rotation, { x: 0, y: 0, z: 1 }).y < 0
    ? Q.rotateVector(center.value.rotation, { x: 0, y: -1, z: 0 }) : undefined;
  const bound = prepareHandStage(context, meetings, row, side, {
    type: "goal", start: stage.start, end: stage.end, ...(contact ? { touch: true } : {}),
    goal: { ...setup?.goal, effector, align, offset, target: { type: "world", transform: center.value } },
  }, start, end, departure, previous, pointing, undefined, normal);
  if (!bound.success) return bound;
  const wrist = bound.value.fixed;
  if (!wrist) return unsupported();
  const x = Q.rotateVector(center.value.rotation, { x: radius, y: 0, z: 0 });
  const z = Q.rotateVector(center.value.rotation, { x: 0, y: 0, z: radius });

  const cycles = count * turns;
  // A rigid translation leaves the grasp and its orientation invariant.
  // Reduce modulo one turn before evaluating either trigonometric function.
  const at = ({ filmSecond: t }: Reader.IInstant): ReturnType<IHandStage["wrist"]> => {
    const phase = t <= start || t >= end ? 0 : (((t - start) / (end - start)) * cycles) % 1;
    const a = angle + 2 * Math.PI * phase;
    return { success: true, value: {
      position: V.addScaled(V.addScaled(wrist.position, x, Math.cos(a)), z, Math.sin(a)),
      rotation: wrist.rotation,
    } };
  };
  const edge = V.addScaled(V.addScaled(wrist.position, x, Math.cos(angle)), z, Math.sin(angle));
  const passage = clearance && previous ? {
    edge: { position: edge, rotation: wrist.rotation },
    above: { position: V.add(edge, clearance.rise), rotation: wrist.rotation },
  } : undefined;
  const period = (end - start) / cycles;
  const decisive = [start, start + period * 0.25, start + period * 0.5, start + period * 0.75, end];
  return { success: true, value: { ...bound.value, fixed: undefined, decisive, wrist: at, independent: at, passage } };
}
