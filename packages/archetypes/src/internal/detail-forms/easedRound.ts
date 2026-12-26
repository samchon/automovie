import type { IDetailForm } from "./IDetailForm";
import { turnedForm } from "./turnedForm";

/** A round solid whose two rims are rounded by a share of its radius, less than half its height. */
export function easedRound(rim: number): IDetailForm.Dress {
  const middle: number = (1 - Math.SQRT1_2) * rim;
  return turnedForm([
    [1 - rim, 0],
    [1 - middle, 0, middle],
    [1, 0, rim],
    [1, 1, -rim],
    [1 - middle, 1, -middle],
    [1 - rim, 1],
  ]);
}
