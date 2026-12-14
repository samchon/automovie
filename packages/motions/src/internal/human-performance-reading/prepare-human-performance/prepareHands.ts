import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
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
  for (const span of spans) {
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
    for (const grip of span.grips) grip.hand = hand;
    if (displayed) exact[span.props[0]!] = true;
  }
  return exact;
}
