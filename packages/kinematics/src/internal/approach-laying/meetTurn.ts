import type { IUnitStep } from "./IUnitStep";
import { cubicBranchRoot } from "./cubicBranchRoot";
import { readTerm } from "./readTerm";
import { shareForRate } from "./shareForRate";
import { stepProduct } from "./stepProduct";

/**
 * Let a coordinate rest at the target at which it turns back while both movements overlap
 * there, in closed form.
 *
 * The movement to the target ends behind it, and the next begins before it. Both are in
 * their last and first bend as long as they overlap. So the one still loses speed while
 * the other gains it the other way, and their sum is 0 once: at the target.
 *
 * When the next movement is slower at `most`, solving `leaving(share) = comingMost` is
 * {@link shareForRate} on `before.step`. Otherwise `lead / whole <= first` lies in piece 0 of
 * `after.step`, where `y = lead / (after.seconds + lead)` solves `y² (1 - y) = q` for an eased
 * step or `y (1 - y) = q` for a level step.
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

  const leavingLeast: number = (before.size * stepProduct(before.step, least)) / before.seconds;
  const [met] = readTerm(after.step, after.share, "left");
  const wholeMost: number = (after.seconds + most) / after.share;
  const comingMost: number =
    (after.size * readTerm(after.step, most / wholeMost, "left")[1]) / met / wholeMost;
  if (comingMost <= leavingLeast) {
    if (comingMost === leavingLeast) return { share: least, lead: most };
    if (comingMost === 0) return { share: 1, lead: most };
    return {
      share: shareForRate(
        before.step,
        (comingMost * before.seconds) / before.size,
        least,
      ),
      lead: most,
    };
  }
  if (leavingLeast <= 0) return { share: least, lead: 0 };
  const coefficients: Float64Array = after.step.coefficients;
  const c3: number = coefficients[3]!;
  let y: number;
  if (c3 !== 0) {
    const scale: number =
      (after.size * 3 * c3 * after.share * after.share * after.share) /
      (met * after.seconds);
    y = cubicBranchRoot(3, (3 * leavingLeast) / scale);
  } else {
    const c2: number = coefficients[2]!;
    const scale: number =
      (after.size * 2 * c2 * after.share * after.share) / (met * after.seconds);
    const q: number = leavingLeast / scale;
    y = (2 * q) / (1 + Math.sqrt(Math.max(0, 1 - 4 * q)));
  }
  return {
    share: least,
    lead: Math.min(most, Math.max(0, (y * after.seconds) / (1 - y))),
  };
}
