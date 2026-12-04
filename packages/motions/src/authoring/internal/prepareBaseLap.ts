import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { planHumanAction } from "../../internal/action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../internal/action-preparation/prepareHumanPlan";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { sitOnLap } from "../../internal/lap-support/sitOnLap";

/** Bind the existing bilateral lap fit to its authored contact clock. */
export function prepareBaseLap<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ILap<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { phases, times, partner } = props;
  const seated: number = phases.time(times.seated);
  const hold: number = phases.end - seated;
  if (!(seated > 0 && hold >= 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "seated",
      value: seated,
      reason: "the seated instant must follow the start and lie within the phases",
      fix: "give some time for the descent before settling",
    });
  const native: IAutoMovieMotionHumanActionPlan = sitOnLap.plan({
    ...context,
    params: { partner, hold },
  });
  match("commit", times.commit);
  match("seatContact", times.contact);
  match("seated", times.seated);
  if (!["leftFoot", "rightFoot"].every((part): boolean =>
    native.contacts.some((contact): boolean =>
      contact.part === part &&
      contact.kind === "plant" &&
      contact.start * native.end <= seated &&
      contact.end === 1,
    ),
  ))
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "partner",
      value: partner,
      reason: "the fitted lap is too high for a sit that keeps both feet planted",
      fix: "stage the partner on a lower seat",
    });
  return prepareHumanPlan(planHumanAction(native, context));

  function match(name: string, authored: Instant | undefined): void {
    if (authored === undefined) return;
    const time: number = phases.time(authored);
    const fitted: number | undefined =
      native.events.find((event): boolean => event.name === name)?.time;
    if (
      fitted !== undefined &&
      Math.abs(fitted - time) <= 16 * Number.EPSILON * Math.max(1, fitted, time)
    ) return;
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: name,
      value: time,
      ...(fitted === undefined ? {} : {
        feasible: { kind: "range", minimum: fitted, maximum: fitted, unit: "s" },
      }),
      reason: "the authored instant differs from the bilateral lap fit on the partner's clock",
      fix: "place the instant at the fitted second",
    });
  }
}
