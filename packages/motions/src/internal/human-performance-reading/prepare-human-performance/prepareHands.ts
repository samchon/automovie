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
  for (const span of spans) {
    const person: IAutoMovieMotionHumanSegment.IPerson =
      readHumanPerformancePerson(self, span.subject);
    const displayed: boolean = followsDisplayedHand(self, person, span);
    const hand: Hand = prepareHand(self, person, span, displayed);
    for (const grip of span.grips) grip.hand = hand;
    if (displayed) exact[span.props[0]!] = true;
  }
  return exact;
}
