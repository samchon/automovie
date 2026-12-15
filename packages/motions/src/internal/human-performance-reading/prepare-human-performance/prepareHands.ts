import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { readHumanPerformancePerson } from "../readHumanPerformancePerson";
import type { Hand } from "./Hand";
import type { IHandSpan } from "./IHandSpan";
import { followsDisplayedHand } from "./followsDisplayedHand";
import { prepareHand } from "./prepareHand";

/**
 * Lay each hand span's trajectory once and attach it to every grip that reads
 * it: a carry and its contact often declare the same hand interval. Each custody
 * instant inside the span, where another span of a prop it carries starts or
 * ends, is a knot of it.
 */
export function prepareHands(
  self: IHumanPerformanceState,
  held: readonly (readonly IAutoMovieMotionHumanPerformanceState.IGrip[])[],
): readonly boolean[] {
  const spans: IHandSpan[] = [];
  for (const [prop, grips] of held.entries())
    for (const grip of grips) {
      if (grip.bone !== undefined || grip.mount !== undefined) continue;
      const end: number = Math.min(grip.end, self.end);
      const span: IHandSpan | undefined = spans.find(
        (each: IHandSpan): boolean =>
          each.subject === grip.subject &&
          each.side === grip.side &&
          each.start === grip.start &&
          each.end === end,
      );
      if (span === undefined)
        spans.push({
          subject: grip.subject,
          side: grip.side,
          start: grip.start,
          end,
          grips: [grip],
          props: [prop],
        });
      else {
        span.grips.push(grip);
        if (span.props.at(-1) !== prop) span.props.push(prop);
      }
    }
  const exact: boolean[] = [];
  // A transfer can move the trunk and hence both wrists. A hand carrying
  // another prop needs the displayed frame at the opposite hand's transfer.
  type TransferTimes = Record<IHandSpan["side"], number[]>;
  const transfers: Map<string, TransferTimes> = new Map();
  for (const { subject, side, start, end } of spans) {
    let times: TransferTimes | undefined = transfers.get(subject);
    if (times === undefined) {
      times = { left: [], right: [] };
      transfers.set(subject, times);
    }
    times[side].push(start, end);
  }
  // An overlay can temporarily take over a grip without changing the
  // displayed wrist. Fit overlapping intervals of that prop together.
  const groups: IHandSpan[] = [];
  for (const span of spans.sort(
    (a: IHandSpan, b: IHandSpan): number => a.start - b.start,
  )) {
    const group: IHandSpan | undefined = groups.find(
      (candidate: IHandSpan): boolean =>
        candidate.subject === span.subject &&
        candidate.side === span.side &&
        candidate.props.length === 1 &&
        span.props.length === 1 &&
        candidate.props[0] === span.props[0] &&
        candidate.end > span.start &&
        span.end > Math.max(0, span.start),
    );
    if (group === undefined) groups.push(span);
    else {
      group.end = Math.max(group.end, span.end);
      group.grips.push(...span.grips);
    }
  }
  for (const span of groups) {
    const person: IAutoMovieMotionHumanSegment.IPerson =
      readHumanPerformancePerson(self, span.subject);
    const displayed: boolean = followsDisplayedHand(self, person, span);
    const hand: Hand = prepareHand(
      self,
      person,
      span,
      displayed,
      transfers.get(span.subject)![span.side === "left" ? "right" : "left"],
    );
    for (const grip of span.grips) {
      const end: number = Math.min(grip.end, self.end);
      grip.hand = grip.start === span.start && end === span.end
        ? hand
        : (t: number, bones: Parameters<Hand>[1]): IAutoMovieRigidTransform =>
            hand(Math.min(end, Math.max(grip.start, t)), bones);
    }
    if (displayed) exact[span.props[0]!] = true;
  }
  return exact;
}
