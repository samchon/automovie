/**
 * Note one broken place of a motion.
 *
 * @param segments Path of the place in the motion.
 * @param found What stands there.
 * @param expected The rule that it breaks.
 * @param kind An inconclusive bound leaves the rule undecided.
 */
export type ReportDamage = (
  segments: readonly (string | number)[],
  found: number | string | null,
  expected: string,
  kind?: "damaged" | "undecided",
) => void;
