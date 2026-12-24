import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { enteredLimbPole } from "../human-action/enteredLimbPole";
import { motionFailure } from "../motion/motionFailure";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import type { MeetingFrames } from "./MeetingFrames";
import { prepareHandStage } from "./prepareHandStage";

/** Resolve a standalone repeated `of` stroke between two hand goal frames. */
export function prepareRepeatStroke(
  context: IGoalContext,
  meetings: MeetingFrames,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "of" }>["props"],
): IAutoMovieResult<IGoalTrack, IAutoMovieCompilerFinding, null> {
  const { performer, action } = row;
  const { stroke, count, events, envelope } = props;
  if (stroke.type !== "between" || events !== undefined || envelope === "sine2" ||
      stroke.from.effector.type !== "hand" || stroke.to.effector.type !== "hand" ||
      stroke.from.effector.side !== stroke.to.effector.side)
    return motionFailure("motion.reach", "service", stroke.type, "a repeated hand stroke between two hand frames",
      "The standalone stroke requires two matching hand goals.", [action, "of"]);
  const side = stroke.from.effector.side;
  const times = new Map(
    row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
  );
  const startName = props.start ?? "start";
  const endName = props.end ?? "end";
  const start = props.start === undefined ? row.entry : times.get(props.start);
  const stop = props.end === undefined
    ? row.interval.end
    : times.get(props.end);
  if (start === undefined || stop === undefined || !(stop >
    start) || stop > row.interval.end ||
      !Number.isSafeInteger(count) || count <= 0)
    return motionFailure("motion.reach", "timing", action, "ordered positive stroke cycles",
      "The standalone stroke needs positive integer cycles on an ordered window.", [action, side]);
  const from = prepareHandStage(
    context,
    meetings,
    row,
    side,
    { type: "goal", start: startName, end: endName, goal: stroke.from },
    start,
    stop,
    start,
  );
  if (!from.success) return from;
  const to = prepareHandStage(
    context,
    meetings,
    row,
    side,
    { type: "goal", start: startName, end: endName, goal: stroke.to },
    start,
    stop,
    start,
  );
  if (!to.success) return to;
  const end = row.interval.end;
  const { share } = Sampling.prepareMinimumJerk();
  const hand = Index[`${side}Hand`];
  const lower = Index[`${side}LowerArm`];
  return {
    success: true,
    value: {
      performer, action, limb: `${side}Arm`, start, end,
      at(instant, owner) {
        const t = instant.filmSecond;
        if (t < start || t > end) return { success: true, value: null };
        const wrist = owner.bones?.[hand];
        const middle = owner.bones?.[lower];
        if (!wrist || !middle) return motionFailure("motion.reach", "reference", performer,
          "an entered wrist and elbow", "The arm has no posed base.", [action, side]);
        const bend = enteredLimbPole(owner, `${side}Arm`) ?? Rigid.preparePoint(owner.root)(middle.worldPosition);
        const a = from.value.wrist(instant, owner);
        if (!a.success) return a;
        let pose: Frame = a.value;
        if (t <= stop) {
          const phase = (t - start) / (stop - start) * count;
          const fraction = phase - Math.floor(phase);
          if (fraction > 0) {
            const b = to.value.wrist(instant, owner);
            if (!b.success) return b;
            const weight = share(2 * Math.min(fraction, 1 - fraction));
            pose = {
              position: V.prepareLerp(a.value.position, b.value.position)(weight),
              rotation: Q.prepareSlerp(a.value.rotation, b.value.rotation)(weight),
            };
          }
        } else if (end > stop) {
          const rest = Rigid.prepareCompose(owner.root)(Rigid.bone(wrist));
          const weight = share((t - stop) / (end - stop));
          pose = {
            position: V.prepareLerp(a.value.position, rest.position)(weight),
            rotation: Q.prepareSlerp(a.value.rotation, rest.rotation)(weight),
          };
        }
        return {
          success: true,
          value: { point: pose.position, rotation: pose.rotation, bend, reach: "exact", contact: from.value.contact },
        };
      },
    },
  };
}
