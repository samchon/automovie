import {
  AutoMovieEngineMath,
  AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { HumanSupportFrame } from "../../carrier/internal/HumanSupportFrame";
import type { IHumanPlan } from "../../compose/prepared/IHumanPlan";
import { requireHumanKeyCurve } from "../../compose/prepared/prepareHumanKeyReader";
import { prepareHumanPlan } from "../../compose/prepared/prepareHumanPlan";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** An authored second paired with a boundary on the source planner's clock. */
export interface IBasePhaseKey {
  time: number;
  source: number;
}

/** The supports under the standing entry's two feet. */
interface IBaseFootSupports {
  left: IAutoMovieMotionHumanContactWindow.ISupport;
  right: IAutoMovieMotionHumanContactWindow.ISupport;
}

/** Admit only supports that can retain world-space plants when time is remapped. */
export function admitBasePhaseSupport(
  context: IAutoMovieMotionHumanActionContext,
  end: number,
): IBaseFootSupports {
  const { feet }: IAutoMovieMotionHumanActionContext["entry"] = context.entry;
  if (!feet.left.planted || !feet.right.planted)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: "unplanted foot",
      reason: "the transition starts on two foot plants",
      fix: "plant both feet before the transition",
    });
  const left: IAutoMovieMotionHumanContactWindow.ISupport =
    HumanSupportFrame.contact(context, "leftFoot");
  const right: IAutoMovieMotionHumanContactWindow.ISupport =
    HumanSupportFrame.contact(context, "rightFoot");
  admit(left);
  if (
    left.kind !== right.kind ||
    (left.kind !== "ground" &&
      right.kind !== "ground" &&
      left.subject !== right.subject)
  )
    admit(right);
  return { left, right };

  function admit(support: IAutoMovieMotionHumanContactWindow.ISupport): void {
    if (support.kind === "ground") return;
    if (support.kind === "prop") {
      const reader: IAutoMovieMotionHumanPropReader = context.prop(
        support.subject,
      );
      const { motion, point, poseAt, mounted, worn, held } = reader.prop;
      const fixed: boolean =
        reader.restsThrough?.(context.offset + end) ??
        (motion === undefined &&
          point === undefined &&
          poseAt === undefined &&
          mounted === undefined &&
          worn === undefined &&
          held === undefined);
      if (fixed) return;
    }
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "support",
      value: support.subject,
      reason: "the transition maps a prepared stance onto the authored clock",
      fix: "use a stationary support for both feet",
    });
  }
}

/** Fit a monotone clock, mapping every source contact boundary in preparation. */
export function prepareBasePhasePlan(
  plan: IHumanPlan,
  keys: readonly IBasePhaseKey[],
  end: number,
  events: readonly IAutoMovieMotionEvent[],
): IAutoMovieMotionHumanPreparedPart {
  return prepareHumanPlan(retimeBasePhasePlan(plan, keys, end, events));
}

/** Map a source plan to the authored clock before applying film-time support. */
export function retimeBasePhasePlan(
  plan: IHumanPlan,
  keys: readonly IBasePhaseKey[],
  end: number,
  events: readonly IAutoMovieMotionEvent[],
): IHumanPlan {
  const clock: AutoMovieEngineMotionKeyCurve.IPrepared = requireHumanKeyCurve(
    AutoMovieEngineMotionKeyCurve.prepare(
      keys.map(({ time, source }): AutoMovieEngineMotionKeyCurve.IKey => ({
        type: "pass",
        time,
        value: source,
      })),
    ),
  );
  const opening: IBasePhaseKey = keys[0]!;
  const closing: IBasePhaseKey = keys[keys.length - 1]!;
  const contacts: IAutoMovieMotionHumanContactWindow[] = plan.contacts.map(
    (contact): IAutoMovieMotionHumanContactWindow => ({
      ...contact,
      start: contact.start === 0 ? 0 : toTime(contact.start * plan.end) / end,
      end: contact.end === 1 ? 1 : toTime(contact.end * plan.end) / end,
    }),
  );
  const { posture, preparePosture, still, legsStill, ...fixed }: IHumanPlan =
    plan;
  return {
    ...fixed,
    end,
    events,
    contacts,
    posture: retime(posture),
    ...(preparePosture === undefined
      ? {}
      : {
          preparePosture: (
            channels: readonly AutoMovieMotionHumanChannel[],
          ): IAutoMovieMotionHumanActionPlan.Read =>
            retime(preparePosture(channels)),
        }),
    ...(still === undefined
      ? {}
      : { still: { start: toTime(still.start), end: toTime(still.end) } }),
    ...(legsStill === undefined
      ? {}
      : {
          legsStill: {
            start: toTime(legsStill.start),
            end: toTime(legsStill.end),
          },
        }),
  };

  function retime(
    read: IAutoMovieMotionHumanActionPlan.Read,
  ): IAutoMovieMotionHumanActionPlan.Read {
    return (t, projection, evaluation) =>
      read(clock.at(t), projection, evaluation);
  }

  function toTime(source: number): number {
    if (source <= opening.source) return opening.time;
    if (source >= closing.source) return closing.time;
    const next: number = keys.findIndex((key): boolean => source <= key.source);
    const upper: IBasePhaseKey = keys[next]!;
    if (source === upper.source) return upper.time;
    return AutoMovieEngineMath.bracketedRoot(
      (t: number): number => clock.at(t) - source,
      keys[next - 1]!.time,
      upper.time,
      1e-9,
    );
  }
}
