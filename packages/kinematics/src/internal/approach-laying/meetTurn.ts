import { FINEST } from "./FINEST";
import type { IUnitStep } from "./IUnitStep";
import { readTerm } from "./readTerm";
import { solveBracket } from "./solveBracket";

/**
 * Let a coordinate rest at the target at which it turns back while both movements overlap
 * there.
 *
 * The movement to the target ends behind it, and the next begins before it. Both are in
 * their last and first bend as long as they overlap. So the one still loses speed while
 * the other gains it the other way, and their sum is 0 once: at the target.
 *
 * @param before The movement to the target: its step, its seconds up to it and its size.
 * @param after The next one, with the seconds between both targets and the share at which
 *   it meets its own.
 * @param stated Seconds by which the next movement shall begin before the target.
 * @returns The share at which the target is met, and the seconds of the lead.
 */
export function meetTurn(
  before: { readonly step: IUnitStep; readonly seconds: number; readonly size: number },
  after: { readonly step: IUnitStep; readonly seconds: number; readonly size: number; readonly share: number },
  stated: number,
): { readonly share: number; readonly lead: number } {
  const first: number = after.step.times[1]!;
  const most: number = Math.min(stated, (first / (1 - first)) * after.seconds);
  // Behind the least share the end of the movement would still go on when the next is fastest.
  const tail: number = after.step.peak * after.seconds -
    (1 -
    after.step.peak) * most;
  const least: number = Math.max(
    before.step.times[2]!,
    before.seconds / (before.seconds + tail),
  );

  const leaving = (share: number): number => {
    const [done, rate] = readTerm(before.step, share, "left");
    return (before.size * rate * share) / done / before.seconds;
  };
  const [met] = readTerm(after.step, after.share, "left");
  const coming = (lead: number): number => {
    const whole: number = (after.seconds + lead) / after.share;
    return (after.size *
      readTerm(after.step, lead / whole, "left")[1]) /
      met /
      whole;
  };
  const comingMost: number = coming(most);
  const leavingLeast: number = leaving(least);
  if (comingMost <= leavingLeast)
    return {
      share: solveBracket((share) => leaving(share) - comingMost, least, 1, FINEST),
      lead: most,
    };
  return {
    share: least,
    lead: solveBracket(
      (lead) => coming(lead) - leavingLeast,
      0,
      most,
      FINEST * after.seconds,
    ),
  };
}
