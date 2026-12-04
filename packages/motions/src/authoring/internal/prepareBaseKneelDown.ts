import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { kneel } from "../../internal/floor-support/kneeling/kneel";
import { motionManner } from "../../compose/internal/motionManner";
import {
  WALK_ROOT_REFERENCE_HIP,
} from "../../compose/locomotion/WALK_ROOT_REFERENCE_HIP";
import type { IHumanPlan } from "../../compose/prepared/IHumanPlan";
import { planHumanAction } from "../../compose/prepared/planHumanAction";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IBasePhaseKey } from "./IBasePhaseKey";
import { admitBasePhaseSupport } from "./admitBasePhaseSupport";
import { prepareBaseKneelPalm } from "./prepareBaseKneelPalm";
import { prepareBaseKneelRise } from "./prepareBaseKneelRise";
import { prepareBasePhasePlan } from "./prepareBasePhasePlan";

/** Place the descent or a supported half-kneel rise on the authored clock. */
export function prepareBaseKneelDown<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IKneelDown<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { phases, times, knees, lead = "right", hands = "free", on } = props;
  const contact: number = phases.time(times.contact);
  const settled: number = phases.time(times.settled);
  if (props.rise === true) {
    if (props.palm !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "rise",
        value: props.palm,
        reason: "the matching half-kneel rise needs free hands and has no palm release",
        fix: "rise from a matching free-handed half-kneel descent",
      });
    return prepareBaseKneelRise(context, props, contact, settled);
  }
  if (!(0 < contact && contact <= settled && settled < phases.end) ||
      (knees === "both" && contact === settled))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "times",
      value: { contact, settled },
      reason: "the landing needs an approach and a bearing interval, and the two knees need separate landings",
      fix: "put contact and settled inside the phases, with settled after contact for both knees",
    });
  if (hands === "floor" && props.palm === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "hands",
      value: hands,
      reason: "the knee target does not specify a separate palm bearing site",
      fix: "name the floor face, hand and arrival in palm",
    });
  if (hands !== "floor" && props.palm !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "palm",
      value: props.palm,
      reason: "a floor palm needs hands set to floor",
      fix: "set hands to floor or omit palm",
    });

  const supports: ReturnType<typeof admitBasePhaseSupport> =
    admitBasePhaseSupport(context, phases.end);
  const preparePalm: ((
    descent: IAutoMovieMotionHumanPreparedPart,
  ) => IAutoMovieMotionHumanPreparedPart) | undefined =
    hands === "floor" && props.palm !== undefined
      ? prepareBaseKneelPalm(context, props, props.palm, settled, supports)
      : undefined;
  // The single-knee pose settles on contact. A later authored settled mark
  // lies on its hold, while the two-knee settled mark lands the second knee.
  const landing: number = knees === "one" ? contact : settled;
  const source: IHumanPlan = planHumanAction(
    kneel.plan({
      ...context,
      params: {
        kind: knees,
        knee: lead,
        hold: phases.end - landing,
        rise: false,
        ...(on === undefined
          ? {}
          : {
              at: {
                kind: "point",
                frame: "world",
                at: context.prepareAim(on)(context.offset + contact).point,
              },
            }),
      },
    }, hands === "thigh" ? "thigh" : "free"),
    context,
  );
  const sourceContact: number = source.events.find(
    ({ name }): boolean => name === "kneeContact",
  )!.time;
  const keys: IBasePhaseKey[] = [
    { time: 0, source: 0 },
    { time: contact, source: sourceContact },
  ];
  if (knees === "both")
    keys.push({ time: settled, source: source.events.find(({ name }): boolean => name === "settled")!.time });
  keys.push({ time: phases.end, source: source.end });

  const events: IAutoMovieMotionEvent[] = [
    { name: "kneeContact", time: contact },
  ];
  if (knees === "both") events.push({ name: "secondKnee", time: settled });
  events.push({ name: "settled", time: settled });
  const descent: IAutoMovieMotionHumanPreparedPart = prepareBasePhasePlan(
    hands !== "thigh"
      ? source
      : {
          ...source,
          hands: knees === "both"
            ? ["left", "right"]
            : [lead === "left" ? "right" : "left"],
        },
    keys,
    phases.end,
    events,
  );
  if (preparePalm !== undefined) return preparePalm(descent);
  if (knees !== "one" || hands !== "free" || context.carrier !== undefined)
    return descent;
  // Keep the descent identifiable when it becomes the next action's entry.
  return {
    ...descent,
    tracks: descent.tracks.map((track) =>
      track.type === "posture"
        ? { ...track, name: prepareBaseKneelRise.DESCENT }
        : track.type === "goals"
          ? { ...track, of: prepareBaseKneelRise.DESCENT }
          : track,
    ),
  };
}

/** Measurements on the same prepared descent. */
export namespace prepareBaseKneelDown {
  /** Read the native descent phases without solving a pose. */
  export function measure(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IMeasureKneel,
  ): IAutoMovieMotionHumanBase.IKneelMeasure {
    const first: number = kneel.PHASES.step + kneel.PHASES.lower;
    const duration: number = first + (props.knees === "both" ? kneel.PHASES.second : 0);
    const scale: number =
      Math.sqrt(context.body.measure.hipHeight / WALK_ROOT_REFERENCE_HIP) *
      motionManner(context, props.manner).tempo;
    return { descent: duration * scale, contact: first / duration, second: 1 };
  }
}
