import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { prepareStageCatch } from "../prop-interception/prepareStageCatch";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";

/** Prepare a one-hand pocket capture over the displayed base. */
export function interceptTakeGloved<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanIntercept.IGloved<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, IAutoMovieMotionHumanPreparedPart | null> {
  const { phases, time, ball, partner, glove, side } = props;
  const contact = phases.time(time);
  AutoMovieMotionHumanEntry.free(context, { side, axis: "side" });
  const beneath = prepareHumanBeneath(context, phases.end);
  const staged = prepareStageCatch({
    ...context,
    params: { ball, partner, glove, hands: "one", hand: side },
  }, { time: contact, posture: (t) => beneath(Math.min(t, phases.end)) });
  if (!staged.success) return {
    ...staged,
    value: staged.value === null ? null : prepareHumanPlan(planHumanAction(staged.value, context), {
      name: "intercept.glove",
      channels: [`${side}Arm`, `${side}Hand`],
      start: 0,
      end: staged.value.end,
    }),
  };
  const { plan } = staged.value;
  const secured = plan.events.find(({ name }) => name === "secured")!.time;
  const end = admitHumanNumericRange("phases.end", phases.end, {
    kind: "range", minimum: secured, maximum: null, unit: "s",
  });
  if (!end.success) return end;
  const fitted = plan.prepare?.() ?? plan;
  const motion = planHumanAction({
    ...fitted,
    ...(plan.hands === undefined ? {} : { hands: plan.hands }),
    ...(plan.holds === undefined ? {} : { holds: plan.holds }),
  }, {});
  const scale = plan.end / phases.end;
  const hand = `${side}Hand` as const;
  const channels: AutoMovieMotionHumanChannel[] = [`${side}Arm`, hand];
  const value: IAutoMovieMotionHumanPreparedPart = prepareHumanPlan({
    ...motion,
    end: phases.end,
    events: motion.events.filter(({ time: t }) => t <= phases.end),
    contacts: motion.contacts.filter(({ part }) => part === hand).map((window) => ({
      ...window,
      start: window.start * scale,
      end: Math.min(1, window.end * scale),
    })),
    holds: (motion.holds ?? []).map((hold) => ({ ...hold, start: hold.start * scale })),
  }, {
    name: "intercept.glove", channels,
    start: plan.events[0]!.time, end: phases.end,
  });
  return { ...staged, value };
}
