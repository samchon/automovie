/**
 * Whether a defence is in time, late or fails against one strike, decided from
 * the two performers' timing before any geometry.
 *
 * The defender starts at `t_start = launch + RT - lead x telegraph`, where `RT`
 * is a simple reaction time from the defender's ex-Gaussian, `lead` the
 * anticipation the defender's skill buys and `telegraph` in [0, 1] how much of
 * the attack its preparation shows. With the defence's own movement time
 * `T_def` and the attacker's contact second `t_hit`, the margin is
 * `m = t_hit - (t_start + T_def)`:
 *
 * - `m >= 0`: in time; the defending limb or head is in place at contact.
 * - `-T_def / 2 < m < 0`: late; the strike lands through the half-made guard.
 * - Otherwise: fail; the strike lands as if undefended.
 *
 * A roundhouse reaches its target in about one simple reaction time (280 to 300
 * ms against a 290 ms elite mean), so a purely reactive defence cannot be in
 * time against a fast kick; anticipation is what makes it possible, which is
 * the evidence this law encodes.
 *
 * A stated outcome is met with a reaction time and a lead inside their 1 to
 * 99 % ranges, or refused with the outcomes they reach. An implausible reaction
 * time is never used.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanDefenceOutcome {
  /** The outcome classes. */
  export type Outcome = "inTime" | "late" | "fail";
}
