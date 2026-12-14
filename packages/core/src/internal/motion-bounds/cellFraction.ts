import {
  divideMotionKeyFractions,
  subtractMotionKeyFractions,
} from "../exact-polynomials/motionKeyFraction";
import type { IHermiteCell } from "./IHermiteCell";
import type { Scalar } from "./Scalar";

export function cellFraction(cell: IHermiteCell, time: Scalar): Scalar {
  return divideMotionKeyFractions(
    subtractMotionKeyFractions(time, cell.epoch),
    cell.duration,
  );
}
