import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

/*
 * One placed action as the audit reads it around the span a solved window owns
 * some of the person's segments (`solvedHumanAuditSpans`): before and after the
 * span as declared, and inside it with the windows of the owned parts removed
 * and the solver's contact episodes that overlap it added as bearing windows
 * (`bear`), their film seconds turned into shares of the action's duration from
 * its start, clamped to [0, 1]. Where the solver owns the root, the inside
 * piece takes no balance judgement (`physical: false`). An action that does not
 * overlap the span is read as it is.
 * Parameter owned: The owned span and whether it takes the root.
 * Parameter solved: The solver's contact episodes of the person, film seconds.
 * Parameter owns: Whether a declared window bears on an owned segment.
 * Returns: The reader of a placed action's pieces, in film order.
 */
export function prepareSplitSolvedHumanAuditSpan(
  owned: prepareSplitSolvedHumanAuditSpan.IOwned,
  solved: readonly prepareSplitSolvedHumanAuditSpan.IContact[],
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
              (contact: prepareSplitSolvedHumanAuditSpan.IContact): boolean =>
                contact.start < end && start < contact.end,
            )
            .map(
              (
                contact: prepareSplitSolvedHumanAuditSpan.IContact,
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

/*
 * The ratio of an action's duration at a film second, clamped to the action.
 */
function prepareRatio(
  span: IAutoMovieMotionHumanAuditMotion.ISpan,
): (t: number) => number {
  const { offset: start, plan }: IAutoMovieMotionHumanAuditMotion.ISpan = span;
  const { end: duration }: IAutoMovieMotionHumanAuditMotion.ISpanPlan = plan;
  return (t: number): number =>
    duration > 0 ? Math.min(1, Math.max(0, (t - start) / duration)) : 0;
}

/*
 * Companion types of prepareSplitSolvedHumanAuditSpan.
 */
export namespace prepareSplitSolvedHumanAuditSpan {
  /*
   * The span a solved window owns, film seconds.
   */
  export interface IOwned {
    /*
     * First film second the solver owns a segment of the person.
     */
    start: number;

    /*
     * Where it ends.
     */
    end: number;

    /*
     * Whether it owns the root segment, the body's whole support.
     */
    root: boolean;
  }

  /*
   * A solver contact episode of the person as a bearing window, film seconds.
   */
  export interface IContact {
    /*
     * The person's part in contact.
     */
    part: IAutoMovieMotionHumanContactWindow["part"];

    /*
     * What it bears on.
     */
    support: IAutoMovieMotionHumanContactWindow.ISupport;

    /*
     * First film second.
     */
    start: number;

    /*
     * Where it ends, film seconds.
     */
    end: number;
  }
}
