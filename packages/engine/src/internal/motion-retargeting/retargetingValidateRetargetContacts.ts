import type {
  IAutoMovieRetargetContactProps,
  IAutoMovieRetargetHandContact,
  IAutoMovieViolationAppendRangeSink,
} from "@automovie/interface";

/**
 * Append field-located errors for an enabled retarget contact policy before
 * source FK or IK. Disabled contact preservation ignores its unused numeric
 * policy; ground callback results are validated only when sampled.
 */
export function retargetingValidateRetargetContacts(
  contacts: IAutoMovieRetargetContactProps | undefined,
  duration: number,
  collector: IAutoMovieViolationAppendRangeSink,
): void {
  if (contacts === undefined || contacts.enabled === false) return;
  if (contacts.tolerance !== undefined)
    collector.range(
      "$input.contacts.tolerance",
      contacts.tolerance,
      0,
      Infinity,
      "contact tolerance",
    );
  (contacts.hands ?? []).forEach(
    (hand: IAutoMovieRetargetHandContact, index: number): void => {
      const base: string = `$input.contacts.hands[${index}]`;
      collector.range(
        `${base}.start`,
        hand.start,
        0,
        duration,
        "hand contact start",
      );
      collector.range(`${base}.end`, hand.end, 0, duration, "hand contact end");
      if (hand.end < hand.start)
        collector.push(
          "temporal",
          `${base}.end`,
          "hand contact end must be at or after start",
          hand.end,
        );
    },
  );
}
