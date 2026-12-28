import { stepShare } from "../path-timing/stepShare";
import type { IUnitStep } from "./IUnitStep";

/**
 * The share of its time at which a unit step has done a part of its way, in closed form.
 *
 * An eased step delegates to {@link stepShare}. A level step has quadratic pieces on
 * `[t_p, t_{p+1}]`, where `c2 u² + c1 u - (done - c0) = 0` has the cancellation-free
 * increasing root `2 d / (c1 + sqrt(c1² + 4 c2 d))`.
 *
 * @param done Part of the way, 0 to 1. One outside of it is reached at the nearer end.
 */
export function shareOfDone(step: IUnitStep, done: number): number {
  if (done <= 0) return 0;
  if (done >= 1) return 1;
  const { times, coefficients }: IUnitStep = step;
  const third0: number = coefficients[3]!;
  if (third0 !== 0)
    return stepShare(
      {
        bends: [times[1]!, times[2]!],
        thirds: [6 * third0, 6 * coefficients[7]!, 6 * coefficients[11]!],
      },
      done,
    );
  const piece: number =
    done < coefficients[4]! ? 0 : done < coefficients[8]! ? 1 : 2;
  const offset: number = 4 * piece;
  const d: number = done - coefficients[offset]!;
  if (d <= 0) return times[piece]!;
  const c1: number = coefficients[offset + 1]!;
  const c2: number = coefficients[offset + 2]!;
  const u: number = (2 * d) / (c1 + Math.sqrt(Math.max(0, c1 * c1 + 4 * c2 * d)));
  return Math.min(times[piece + 1]!, times[piece]! + u);
}
