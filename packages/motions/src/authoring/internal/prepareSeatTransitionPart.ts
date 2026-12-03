import {
  AutoMovieEngineMath,
  AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import type { IHumanPlan } from "../../compose/prepared/IHumanPlan";
import { planHumanAction } from "../../compose/prepared/planHumanAction";
import { requireHumanKeyCurve } from "../../compose/prepared/prepareHumanKeyReader";
import { prepareHumanPlan } from "../../compose/prepared/prepareHumanPlan";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Require room for preparation, transfer, and completion on the authored clock. */
export function admitSeatTransitionTimes(
  first: number,
  second: number,
  end: number,
): void {
  if (0 < first && first < second && second < end) return;
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "at",
    value: [first, second],
    reason: "both transition instants must be strictly ordered inside the action",
    fix: "leave positive time before, between and after the two instants",
  });
}

/** Check that world-space seat and foot plants survive retiming. */
export function admitStationarySeat(
  context: IAutoMovieMotionHumanActionContext,
  end: number,
): void {
  const checked: Set<string> = new Set();
  for (const { part, support } of context.entry.supports) {
    if (part !== "seat" && part !== "leftFoot" && part !== "rightFoot")
      continue;
    if (support.kind === "prop") check(support.subject);
    if (support.kind === "person") refuse(support.subject);
  }
  function check(subject: string): void {
    if (checked.has(subject)) return;
    checked.add(subject);
    const reader: IAutoMovieMotionHumanPropReader = context.prop(subject);
    const rests: boolean =
      reader.restsThrough?.(context.offset + end) ??
      (reader.prop.motion === undefined &&
        reader.prop.point === undefined &&
        reader.prop.poseAt === undefined &&
        reader.prop.mounted === undefined &&
        reader.prop.worn === undefined &&
        reader.prop.held === undefined);
    if (!rests) refuse(subject);
  }
  function refuse(subject: string): never {
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "seat",
      value: subject,
      reason: "the transition needs fixed seat and foot supports",
      fix: "use stationary supports for the whole transition",
    });
  }
}

/**
 * Place the legacy grounded transition on its authored clock. The shared key
 * curve keeps the time rate continuous through the two event keys. Its
 * inverse is read only during preparation, for contact window endpoints.
 */
export function prepareSeatTransitionPart(
  context: IAutoMovieMotionHumanActionContext,
  plan: IAutoMovieMotionHumanActionPlan,
  [first, second]: readonly [IAutoMovieMotionEvent, IAutoMovieMotionEvent],
  end: number,
): IAutoMovieMotionHumanPreparedPart {
  const source: IHumanPlan = planHumanAction(plan, context);
  const firstAt: number = source.events.find(
    ({ name }): boolean => name === first.name,
  )!.time;
  const secondAt: number = source.events.find(
    ({ name }): boolean => name === second.name,
  )!.time;
  const read: AutoMovieEngineMotionKeyCurve.IPrepared = requireHumanKeyCurve(
    AutoMovieEngineMotionKeyCurve.prepare([
      { type: "pass", time: 0, value: 0 },
      { type: "pass", time: first.time, value: firstAt },
      { type: "pass", time: second.time, value: secondAt },
      { type: "pass", time: end, value: source.end },
    ]),
  );
  const firstShare: number = firstAt / source.end;
  const secondShare: number = secondAt / source.end;
  const authoredFirst: number = first.time / end;
  const authoredSecond: number = second.time / end;
  const contacts: IAutoMovieMotionHumanContactWindow[] = source.contacts.map(
    (contact): IAutoMovieMotionHumanContactWindow => ({
      ...contact,
      start: toShare(contact.start),
      end: toShare(contact.end),
    }),
  );
  return prepareHumanPlan({
    ...source,
    end,
    events: [first, second],
    contacts,
    posture: (
      ...[t, projection, evaluation]: Parameters<IHumanPlan["posture"]>
    ): IAutoMovieMotionHumanPosture =>
      source.posture(read.at(t), projection, evaluation),
  });

  function toShare(share: number): number {
    if (share === 0 || share === 1) return share;
    if (share === firstShare) return authoredFirst;
    if (share === secondShare) return authoredSecond;
    const native: number = share * source.end;
    const low: number =
      share < firstShare ? 0 : share < secondShare ? first.time : second.time;
    const high: number =
      share < firstShare ? first.time : share < secondShare ? second.time : end;
    // Match the prepared motion's 1 ns editorial time resolution.
    return (
      AutoMovieEngineMath.bracketedRoot(
        (t: number): number => read.at(t) - native,
        low,
        high,
        1e-9,
      ) / end
    );
  }
}
