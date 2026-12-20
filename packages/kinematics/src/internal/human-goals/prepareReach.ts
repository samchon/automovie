import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFrameTargetMeeting as Meeting,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import { goalFrame } from "./goalFrame";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import type { IHandStage } from "./IHandStage";
import { prepareHandStage } from "./prepareHandStage";

export function prepareReach(
  context: IGoalContext,
  meetings: ReadonlyMap<Meeting, Frame>,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "reachArm" }>["props"],
): IAutoMovieResult<IGoalTrack, IAutoMovieCompilerFinding, null> {
  const { performer, action } = row;
  const { stages, side, elbow } = props;
  if (props.beneath !== undefined || props.recourse?.length || props.carrierRecourse?.length ||
      props.upright !== undefined || props.shape || props.keep || props.rests?.length || props.brace ||
      (elbow && elbow.type !== "pole"))
    return motionFailure("motion.reach", "service", action, "a free arm on its entered pose",
      "The arm needs an additional posture, bend, hand or clearance solve.", [action, side]);
  const times = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
  const start = props.start === undefined ? row.entry : times.get(props.start);
  const back = props.back === undefined ? undefined : times.get(props.back);
  if (!stages.length || start === undefined || (props.back !== undefined && back === undefined))
    return motionFailure("motion.reach", "timing", action, "stages on a bound reach clock",
      "The arm is missing a stage or boundary instant.", [action, side]);
  const end = Math.min(back ?? row.interval.end, row.interval.end);
  const prepared: IHandStage[] = [];
  const released: Frame[] = [];
  let departure = start;
  for (const [i, stage] of stages.entries()) {
    if (stage.type !== "goal") return motionFailure("motion.reach", "service", stage.type,
      "a held goal stage", "The requested continuous stroke or trace has no bound path.", [action, side, i]);
    const arrival = times.get(stage.start);
    const leave = stage.end ?? stages[i + 1]?.start;
    const stop = leave === undefined ? back ?? row.interval.end : times.get(leave);
    if (arrival === undefined || stop === undefined || arrival < departure || stop < arrival ||
        (back !== undefined && stop > back))
      return motionFailure("motion.reach", "timing", stage.start, "ordered reach and hold instants",
        "A stage overlaps another stage or lies outside the reach.", [action, side, i]);
    const bound = prepareHandStage(context, meetings, row, side, stage, arrival, stop, departure);
    if (!bound.success) return bound;
    prepared.push(bound.value);
    if (stop < end) {
      const instant: Reader.IInstant = { filmSecond: stop, side: "left" };
      const actor = context.base(performer, instant);
      if (!actor) return motionFailure("motion.reach", "reference", performer, "the base at release",
        "The arm cannot leave its site without a release pose.", [action, side, i]);
      const last = bound.value.wrist(instant, actor);
      if (!last.success) return last;
      released[i] = last.value;
    }
    departure = stop;
  }
  // three.js 7817146 src/math/MathUtils.js:188-197 and Quaternion.js:709-760.
  // test/unit/src/math/MathUtils.tests.js:90-100 and Quaternion.tests.js:97-158.
  const { share } = Sampling.prepareMinimumJerk();
  function blend(a: Frame, b: Frame, fraction: number): Frame {
    const u = share(fraction);
    return { position: V.prepareLerp(a.position, b.position)(u), rotation: Q.prepareSlerp(a.rotation, b.rotation)(u) };
  }
  const hand = Index[`${side}Hand`];
  const lower = Index[`${side}LowerArm`];
  return { success: true, value: {
    performer, action, limb: `${side}Arm`, start, end,
    at(instant, owner) {
      const t = instant.filmSecond;
      if (t < start || t > end) return { success: true, value: null };
      const wrist = owner.bones?.[hand];
      const middle = owner.bones?.[lower];
      if (!wrist || !middle) return motionFailure("motion.reach", "reference", performer,
        "an entered wrist and elbow", "The arm has no posed base.", [action, side]);
      let bend = Rigid.preparePoint(owner.root)(middle.worldPosition);
      if (elbow) {
        const pole = goalFrame(context, elbow.target, instant, owner);
        if (!pole.success) return pole;
        bend = pole.value.position;
      }
      const rest = (): Frame => Rigid.prepareCompose(owner.root)(Rigid.bone(wrist));
      let pose: Frame | undefined;
      let held: IHandStage | undefined;
      for (let i = 0; i < prepared.length; ++i) {
        const stage = prepared[i]!;
        if (t > stage.end || (t === stage.end && instant.side !== "left" && t !== stage.start &&
            prepared[i + 1]?.start === t)) continue;
        const target = stage.wrist(instant, owner);
        if (!target.success) return target;
        if (t < stage.start) {
          const from = i ? prepared[i - 1]!.end : start;
          pose = blend(i ? released[i - 1]! : rest(), target.value, (t - from) / (stage.start - from));
        } else {
          pose = target.value;
          held = stage;
        }
        break;
      }
      if (!pose) {
        const last = prepared.length - 1;
        const from = prepared[last]!.end;
        pose = back === undefined ? released[last]! :
          blend(released[last]!, rest(), (t - from) / (back - from));
      }
      return { success: true, value: {
        point: pose.position, rotation: pose.rotation, bend, reach: "exact",
        ...(held ? { contact: held.contact, limits: held.limits, touch: held.touch } : {}),
      } };
    },
  } };
}
