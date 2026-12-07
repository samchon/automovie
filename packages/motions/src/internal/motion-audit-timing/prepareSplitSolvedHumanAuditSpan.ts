import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import type { IHumanAuditOwnedRange } from "./IHumanAuditOwnedRange";
import type { IHumanAuditSolverContact } from "./IHumanAuditSolverContact";

/** Substitute solver bearing contacts only in the overlap it owns. */
export function prepareSplitSolvedHumanAuditSpan(
  owned: IHumanAuditOwnedRange,
  solved: readonly IHumanAuditSolverContact[],
  owns: (window: IAutoMovieMotionHumanContactWindow) => boolean,
): (
  span: IAutoMovieMotionHumanAuditMotion.ISpan,
) => IAutoMovieMotionHumanAuditMotion.ISpan[] {
  return (
    span: IAutoMovieMotionHumanAuditMotion.ISpan,
  ): IAutoMovieMotionHumanAuditMotion.ISpan[] => {
    if (span.entryTime >= owned.end || owned.start >= span.end) return [span];
    const start: number = Math.max(span.entryTime, owned.start);
    const end: number = Math.min(span.end, owned.end);
    const ratio: (t: number) => number = prepareRatio(span);
    const inside: IAutoMovieMotionHumanAuditMotion.ISpan = {
      ...span,
      entryTime: start,
      end,
      ...(owned.root ? { physical: false } : {}),
      plan: {
        ...span.plan,
        contacts: [
          ...span.plan.contacts.filter(
            (window: IAutoMovieMotionHumanContactWindow): boolean =>
              !owns(window),
          ),
          ...solved
            .filter(
              (contact: IHumanAuditSolverContact): boolean =>
                contact.start < end && start < contact.end,
            )
            .map(
              (
                contact: IHumanAuditSolverContact,
              ): IAutoMovieMotionHumanContactWindow => ({
                part: contact.part,
                kind: "bear",
                start: ratio(Math.max(start, contact.start)),
                end: ratio(Math.min(end, contact.end)),
                support: contact.support,
              }),
            ),
        ],
      },
    };
    return [
      ...(span.entryTime < start ? [{ ...span, end: start }] : []),
      inside,
      ...(end < span.end ? [{ ...span, entryTime: end }] : []),
    ];
  };
}

/** Convert film seconds into the action's clamped phase share. */
function prepareRatio(
  span: IAutoMovieMotionHumanAuditMotion.ISpan,
): (t: number) => number {
  const { offset: start, plan }: IAutoMovieMotionHumanAuditMotion.ISpan = span;
  const { end }: IAutoMovieMotionHumanAuditMotion.ISpanPlan = plan;
  return (t: number): number =>
    end > 0 ? Math.min(1, Math.max(0, (t - start) / end)) : 0;
}
