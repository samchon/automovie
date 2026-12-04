import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionEvent,
} from "@automovie/interface";
import { expectHumanBase } from "../../entry-support/expectHumanBase";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { prepareBaseKneelRise } from "./prepareBaseKneelRise";
import {
  admitBasePhaseSupport,
} from "../../../authoring/internal/admitBasePhaseSupport";
import { prepareBaseKneelPalm } from "../../../authoring/internal/prepareBaseKneelPalm";
import type { IHumanPlan } from "../../../compose/prepared/IHumanPlan";
import { planHumanAction } from "../../../compose/prepared/planHumanAction";
import { planKneel } from "./planKneel";
import type { IBasePhaseKey } from "../../../authoring/internal/IBasePhaseKey";
import { prepareBasePhasePlan } from "../../../authoring/internal/prepareBasePhasePlan";
import { HALF_KNEEL_DESCENT_TRACK } from "./HALF_KNEEL_DESCENT_TRACK";

/** Place the descent or a supported half-kneel rise on the authored clock. */
export function prepareBaseKneelDown<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IKneelDown<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  expectHumanBase(context, props.rise === true ? "kneeling" : "standing");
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
    planKneel({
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
        ? { ...track, name: HALF_KNEEL_DESCENT_TRACK }
        : track.type === "goals"
          ? { ...track, of: HALF_KNEEL_DESCENT_TRACK }
          : track,
    ),
  };
}
