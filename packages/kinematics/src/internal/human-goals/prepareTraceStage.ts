import {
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
import { motionFailure } from "../motion/motionFailure";
import { goalFrame } from "./goalFrame";
import type { IGoalContext } from "./IGoalContext";
import type { IHandStage } from "./IHandStage";
import type { MeetingFrames } from "./MeetingFrames";
import { prepareHandStage } from "./prepareHandStage";

type Stage = Extract<IHumanAction.Part, { type: "reachArm" }>["props"]["stages"][number];

/** Translate the fitted wrist along a circle in a stationary material frame. */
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
    "a uniform circle in a stationary frame", "The stroke requires a different path or contact law.",
    [row.action, side, stage.start]);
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
  if (!(start < end && radius > 0 && Number.isFinite(radius) && turns >= 1 && Number.isSafeInteger(turns) &&
      count >= 1 && Number.isSafeInteger(count) && Number.isSafeInteger(count * turns)))
    return motionFailure("motion.reach", "range", radius, "positive radius, span and whole turns",
      "The circle has no finite traversal.", [row.action, side, stage.start]);
  const instant = { filmSecond: row.entry };
  const center = goalFrame(context, frame, instant, owner);
  if (!center.success) return center;
  const local = Rigid.prepareRelative(center.value)(owner.root).position;
  const angle = typeof path.start === "number" ? path.start * (Math.PI / 180) :
    local.x === 0 && local.z === 0 ? NaN : Math.atan2(local.z, local.x);
  if (!Number.isFinite(angle)) return motionFailure("motion.reach", "reference", stage.start,
    "a finite start angle or a unique nearest point", "The circle has no defined start.", [row.action, side]);
  // The offset describes the working point and orientation in the path
  // frame. Bind it once at the centre. Only the path frame turns the radii.
  const offset = setup?.goal.offset;
  const normal = offset && effector.type === "held" && effector.axis && !effector.axis.edge &&
    Q.rotateVector(offset.rotation, { x: 0, y: 0, z: 1 }).y < 0
    ? Q.rotateVector(center.value.rotation, { x: 0, y: -1, z: 0 }) : undefined;
  const bound = prepareHandStage(context, meetings, row, side, {
    type: "goal", start: stage.start, end: stage.end, ...(contact ? { touch: true } : {}),
    goal: { ...setup?.goal, effector, align, target: { type: "world", transform: center.value } },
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
  return { success: true, value: { ...bound.value, fixed: undefined, wrist: at, independent: at } };
}
