import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFrameTarget,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareHeldAim } from "../human-held-reach/prepareHeldAim";
import { prepareRigidPath } from "../human-custody/prepareRigidPath";
import { motionFailure } from "../motion/motionFailure";
import { goalFrame } from "./goalFrame";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import type { IHandStage } from "./IHandStage";
import { prepareHandStage } from "./prepareHandStage";
import { prepareTraceStage } from "./prepareTraceStage";
import type { MeetingFrames } from "./MeetingFrames";

interface IReachTrack extends IGoalTrack {
  readonly contacts: readonly Reader.IContact[];
}

export function prepareReach(
  context: IGoalContext,
  meetings: MeetingFrames,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "reachArm" }>["props"],
  enteredWrist?: Frame,
  repeat?: Extract<IHumanAction.Part, { type: "of" }>["props"],
  partnerEntry?: number,
  aim?: Extract<IHumanAction.Part, { type: "aim" }>["props"],
): IAutoMovieResult<IReachTrack, IAutoMovieCompilerFinding, null> {
  const { performer, action } = row;
  const { side, elbow } = props;
  const [first, second] = props.stages;
  if (repeat && (first?.type !== "goal" || second || (repeat.stroke.type === "meeting"
      ? first.goal.target.type !== "meeting" || !first.touch : repeat.end !== first.end)))
    return motionFailure("motion.reach", "service", action, "one matching hand stroke",
      "The repeated stroke must occupy the complete hand goal.", [action, side]);
  // A stroke's setup names its frame and effector. With no hold between
  // them, approach the first point of the path directly.
  const setup = first?.type === "goal" && !first.end && !first.touch && !first.fixedWrist &&
    second?.type === "stroke" && (second.stroke.type === "trace" || second.stroke.type === "twist" ||
      second.stroke.type === "pivot") && first.start === second.start
    ? first : undefined;
  const stages = setup ? props.stages.slice(1) : props.stages;
  // Fixed goals may already have recruited a planted lean on the base
  // track. The same exact wrist and range tests still apply at contact.
  const lean = props.recourse?.length === 1 && props.recourse[0] === "lean" &&
    (first?.type === "trace" || (first?.type === "goal" && !second &&
      (first.goal.target.type === "world" || (first.goal.target.type === "site" && first.goal.target.entity &&
        context.declarations.get(first.goal.target.entity)?.fixed))));
  if (props.beneath !== undefined || (props.recourse?.length && !lean) || props.carrierRecourse?.length ||
      (props.shape && props.shape !== "flat" && props.shape !== "point" && props.shape !== "fist") ||
      props.keep || props.rests?.length || props.brace ||
      (elbow && elbow.type !== "pole" && !(elbow.type === "preset" &&
        (elbow.preset === "akimbo" || elbow.preset === "forward"))))
    return motionFailure("motion.reach", "service", action, "a free arm on its entered pose",
      "The arm needs an additional posture, bend, hand or clearance solve.", [action, side]);
  const times = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
  // The entered body stays on its base throughout an unassisted reach.
  // An upright cue is already satisfied, but must still name an instant.
  if (props.upright !== undefined && !times.has(props.upright))
    return motionFailure("motion.reach", "timing", props.upright, "a bound upright cue",
      "The return to the base has no declared instant.", [action, side, "upright"]);
  const start = props.start === undefined ? row.entry : times.get(props.start);
  const back = props.back === undefined ? undefined : times.get(props.back);
  if (!stages.length || start === undefined || (props.back !== undefined && back === undefined))
    return motionFailure("motion.reach", "timing", action, "stages on a bound reach clock",
      "The arm is missing a stage or boundary instant.", [action, side]);
  const end = Math.min(back ?? row.interval.end, row.interval.end);
  const opening = stages[0]!;
  const effector = setup ? setup.goal.effector : opening.type === "goal" ? opening.goal.effector :
    opening.type === "stroke" && opening.stroke.type === "trace" ? opening.stroke.effector :
    opening.type === "trace" ? opening.effector : undefined;
  const held = effector?.type === "held" ? effector.prop : undefined;
  const prepared: IHandStage[] = [];
  const contacts: Reader.IContact[] = [];
  const released: Frame[] = [];
  const hand = Index[`${side}Hand`];
  const lower = Index[`${side}LowerArm`];
  function wristOf(actor: Reader.ISubject | undefined): Frame | undefined {
    const wrist = actor?.bones?.[hand];
    return actor && wrist && Rigid.prepareCompose(actor.root)(Rigid.bone(wrist));
  }
  function rest(instant: Reader.IInstant): Frame | undefined {
    return wristOf(context.base(performer, instant));
  }
  let traceBase: Reader.ISubject | undefined;
  let carry: Reader.ISubject | undefined;
  const approaches = new Map<number, (second: number) => Frame>();
  const departures: Frame[] = [];
  let departure = start;
  for (const [i, stage] of stages.entries()) {
    if (stage.type === "course") return motionFailure("motion.reach", "service", stage.type,
      "a held goal stage", "The requested continuous stroke or trace has no bound path.", [action, side, i]);
    const arrival = times.get(stage.start);
    const leave = stage.end ?? stages[i + 1]?.start;
    const stop = leave === undefined ? back ?? row.interval.end : times.get(leave);
    if (arrival === undefined || stop === undefined || arrival < departure || stop < arrival ||
        (back !== undefined && stop > back))
      return motionFailure("motion.reach", "timing", stage.start, "ordered reach and hold instants",
        "A stage overlaps another stage or lies outside the reach.", [action, side, i]);
    let previous: Frame | undefined = i ? released[i - 1] : enteredWrist;
    if (stage.type !== "goal" && !traceBase) {
      const sampled = (context.traceEntry ?? context.base)(performer, { filmSecond: row.entry });
      if (sampled && "success" in sampled) return sampled;
      if (!sampled) return motionFailure("motion.reach", "reference", performer,
        "the entered performer", "The trace has no measured opening pose.", [action, side, i]);
      traceBase = sampled;
      if (!i && !previous && start === row.entry && (!held || start === 0))
        previous = wristOf(sampled);
    }
    if (stage.type !== "goal" && !i && !previous && held) {
      const incoming = (context.traceEntry ?? context.base)(performer, { filmSecond: start,
        side: start > 0 ? "left" : "right" });
      if (incoming && "success" in incoming) return incoming;
      carry = incoming;
      previous = wristOf(incoming);
      if (!previous) return motionFailure("motion.reach", "reference", performer,
        "the incoming wrist", "The held trace has no measured entry.", [action, side, i]);
    }
    let bound = stage.type === "goal"
      ? prepareHandStage(context, meetings, row, side, stage, arrival, stop, departure, previous, props.shape === "point", repeat)
      : prepareTraceStage(context, meetings, row, side, stage, arrival, stop, departure, previous,
          props.shape === "point", traceBase!, i === 0 ? setup : undefined);
    if (!bound.success) return bound;
    if (aim) {
      if (stages.length !== 1 || stage.type !== "goal" || repeat || !back)
        return motionFailure("motion.aim", "service", action, "one held goal with a return",
          "The aim needs a single approach and release.", [action, side]);
      bound = prepareHeldAim(context, row, side, aim, stage, bound.value, start, back, times);
      if (!bound.success) return bound;
    }
    prepared.push(bound.value);
    if (stage.type === "goal" && stage.touch && arrival <= end) {
      const { effector, target, offset } = stage.goal;
      if (effector.type === "hand" && effector.surface === "grip" && target.type === "site" &&
          target.entity && context.declarations.has(target.entity) && !offset && !target.along)
        contacts.push({
          performer, action, counterpart: target.entity, start: arrival, end: Math.min(stop, end),
          part: `${side}Hand`, kind: "grip",
          support: { kind: "prop", subject: target.entity, point: target.site, carries: false },
        });
    }
    if (stage.type === "goal" && stage.touch && stage.goal.target.type === "place" && stage.goal.target.name === "behindHead" &&
        arrival <= end) contacts.push({
      performer, action, counterpart: null, start: arrival, end: Math.min(stop, end),
      part: `${side}Hand`, kind: "bear", load: 0, region: side === "left" ? "palmLeft" : "palmRight",
      support: { kind: "person", subject: performer, type: "region", region: "headBack" },
    });
    if (arrival > departure && (departure < end || (i === 0 && start === end))) {
      const from = previous ?? rest({ filmSecond: start,
        side: held && start > 0 ? "left" : "right" });
      if (!from) return motionFailure("motion.reach", "reference", performer, "the wrist at departure",
        "The arm cannot approach without an entered wrist.", [action, side, i]);
      if (bound.value.fixed) {
        const path = prepareRigidPath([{ time: departure, pose: from }, { time: arrival, pose: bound.value.fixed }]);
        if (!path) return motionFailure("motion.reach", "timing", action, "a positive approach interval",
          "The approach has no time to travel.", [action, side, i]);
        approaches.set(i, path);
      } else departures[i] = from;
    }
    if (stop < end && bound.value.fixed) released[i] = bound.value.fixed;
    else if (stop < end) {
      const instant: Reader.IInstant = arrival === stop ? { filmSecond: stop } : { filmSecond: stop, side: "left" };
      let last: ReturnType<IHandStage["wrist"]>;
      if (bound.value.independent) last = bound.value.independent(instant);
      else {
        const actor = context.base(performer, instant);
        if (!actor) return motionFailure("motion.reach", "reference", performer, "the base at release",
          "The arm cannot leave its site without a release pose.", [action, side, i]);
        last = bound.value.wrist(instant, actor);
      }
      if (!last.success) return last;
      released[i] = last.value;
    }
    departure = stop;
  }
  let withdraw: ((second: number) => Frame) | null = null;
  const last = prepared.length - 1;
  const release = prepared[last]!.end;
  if (back !== undefined && release < end) {
    const finish = rest({ filmSecond: back, side: "left" });
    if (!finish) return motionFailure("motion.reach", "reference", performer, "the wrist at rest",
      "The arm has no return pose.", [action, side]);
    withdraw = prepareRigidPath([{ time: release, pose: released[last]! }, { time: back, pose: finish }]);
    if (!withdraw) return motionFailure("motion.reach", "timing", action, "a positive withdrawal interval",
      "The arm has no time to return.", [action, side]);
  }
  // three.js 7817146 src/math/MathUtils.js:188-197 and Quaternion.js:709-760.
  // test/unit/src/math/MathUtils.tests.js:90-100 and Quaternion.tests.js:97-158.
  const { share } = Sampling.prepareMinimumJerk();
  function blend(a: Frame, b: Frame, fraction: number): Frame {
    const u = share(fraction);
    return { position: V.prepareLerp(a.position, b.position)(u), rotation: Q.prepareSlerp(a.rotation, b.rotation)(u) };
  }
  const target = opening.type === "goal" ? opening.goal.target : undefined;
  const local =
    target?.type === "proportional" && target.of.type === "link" &&
    (target.of.entity === undefined || target.of.entity === performer) &&
    !target.toward && !target.x?.from && !target.y?.from && !target.z?.from;
  const offer = opening.type === "goal" && !opening.touch && target?.type === "meeting" &&
    target.meeting.kind === "handshake" && target.meeting.at?.type === "world" &&
    prepared[0]!.start < release;
  // A world hold prescribes the palm only from arrival through release.
  // Interpolating the wrist in space before contact can force a straight
  // resting arm through an infeasible swivel despite valid endpoints.
  function absolute(frame: IAutoMovieMotionFrameTarget): boolean {
    return frame.type === "world" || (frame.type === "offset" && absolute(frame.of));
  }
  const aimed = props.shape === "flat" && target?.type === "aimed" &&
    absolute(target.at) && absolute(target.toward) && absolute(target.roll);
  const world = opening.type === "goal" && !opening.touch && effector?.type === "hand" &&
    ((aimed && effector.surface === "palm") || (!props.shape && (
    (target?.type === "world" && (effector.surface ?? "palm") === "palm") ||
    (target?.type === "site" && target.entity !== undefined && effector.surface === "grip" &&
      context.declarations.get(target.entity)?.fixed && !context.props.drives?.has(target.entity)))));
  const keyed = elbow?.type === "preset" && !repeat && !enteredWrist && !held &&
    stages.every((stage) => stage.type === "goal" && stage.goal.effector.type === "hand") &&
    prepared.every((stage, i) => stage.start > (i ? prepared[i - 1]!.end : start)) &&
    back === end && release < end;
  const closing = props.shape === "fist" && effector?.type === "hand" && effector.surface === "fist" &&
    target?.type === "offset" && target.of.type === "root" && target.of.entity === undefined &&
    release === end && back === undefined;
  // A reaction that begins at contact leaves the partner stationary for
  // every delayed approach read. Fit the arm at the two boundaries and
  // blend its joints outside the stroke. The held stroke still tracks
  // every live displacement, including the partner's lean.
  const ready = prepared[0]!.start;
  const answering = repeat?.stroke.type === "between" && partnerEntry === ready &&
    opening.type === "goal" && opening.touch;
  // Extend the stated return half-stroke backwards from first contact.
  // Bending straight to contact can sweep an extended finger through
  // the target before arrival, even when every joint stays in range.
  const away = answering ? ready - (release - ready) / (2 * repeat.count) : ready;
  // The paired pump prescribes both wrists only while the palms meet.
  // Withdraw in joint space so a straight arm retains its terminal twist.
  const clasp = repeat?.stroke.type === "meeting";
  const free = stages.length === 1 && !elbow && !enteredWrist && !held && start < away &&
    ((closing && !repeat) || ((answering || clasp || (!repeat && (local || offer || world))) && back === end && release < end));
  // Outside a single circular stroke the tool leaves and returns to the
  // measured carry. Its path within the stroke remains fully constrained.
  const returning = carry && setup && !elbow && stages.length === 1 &&
    back === end && start < prepared[0]!.start && release < end;
  return { success: true, value: {
    performer, action, held, limb: `${side}Arm`, start, end, contacts,
    freeArm: free || keyed || returning ? { arrival: away, release, clasp, fixed: !keyed && (offer || world),
      stages: keyed ? prepared : undefined,
      base: (instant) => returning && (instant.filmSecond === start || instant.filmSecond === end)
        ? carry : context.base(performer, instant) } : undefined,
    at(instant, owner) {
      const t = instant.filmSecond;
      if (t < start || t > end) return { success: true, value: null };
      const wrist = owner.bones?.[hand];
      const middle = owner.bones?.[lower];
      if (!wrist || !middle) return motionFailure("motion.reach", "reference", performer,
        "an entered wrist and elbow", "The arm has no posed base.", [action, side]);
      let bend = Rigid.preparePoint(owner.root)(middle.worldPosition);
      if (elbow?.type === "preset") {
        const shoulder = owner.bones?.[Index[`${side}UpperArm`]];
        const waist = owner.bones?.[Index.hips];
        if (!shoulder || !waist) return motionFailure("motion.reach", "reference", performer,
          "a shoulder and pelvis", "The wide elbow needs a waist-height pole.", [action, side]);
        const width = V.distance(shoulder.worldPosition, middle.worldPosition);
        // Both poles lie below the shoulder. The forward preset uses
        // the sagittal plane instead of the lateral plane of an akimbo arm.
        const forward = elbow.preset === "forward";
        bend = Rigid.preparePoint(owner.root)({
          x: shoulder.worldPosition.x + (forward ? 0 : side === "left" ? width : -width),
          y: waist.worldPosition.y, z: shoulder.worldPosition.z + (forward ? width : 0),
        });
      } else if (elbow) {
        const pole = goalFrame(context, elbow.target, instant, owner);
        if (!pole.success) return pole;
        bend = pole.value.position;
      }
      let pose: Frame;
      let held: IHandStage | undefined;
      // Drake a09e1934 common/trajectories/piecewise_trajectory.cc:54-82 and
      // test/piecewise_trajectory_test.cc:53-80. A left limit owns the preceding span.
      let low = 0;
      let high = prepared.length;
      while (low < high) {
        const mid = Math.floor((low + high) / 2);
        const stage = prepared[mid]!;
        if (t > stage.end || (t === stage.end && instant.side !== "left" &&
            t !== stage.start && prepared[mid + 1]?.start === t)) low = mid + 1;
        else high = mid;
      }
      const i = low;
      const path = approaches.get(i);
      if (i === prepared.length) pose = withdraw ? withdraw(t) : released[last]!;
      else if (path && t < prepared[i]!.start) pose = path(t);
      else if (t === prepared[i]!.end && released[i]) {
        // A cut on the carrier after release must not move the departing hand.
        pose = released[i]!;
        held = prepared[i];
      } else {
        const stage = prepared[i]!;
        const returningStroke = free && answering && t >= away && t < ready;
        const target = stage.wrist(instant, owner, returningStroke);
        if (!target.success) return target;
        if (returningStroke) pose = target.value;
        else if (t < stage.start) {
          const from = i ? prepared[i - 1]!.end : start;
          pose = blend(departures[i]!, target.value, (t - from) / (stage.start - from));
        } else {
          pose = target.value;
          held = stage;
        }
      }
      return { success: true, value: {
        point: pose.position, rotation: pose.rotation, bend, reach: "exact",
        ...(held ? { contact: held.contact, limits: held.limits, touch: held.touch } : {}),
      } };
    },
  } };
}
