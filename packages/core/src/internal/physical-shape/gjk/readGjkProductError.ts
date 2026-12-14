import { powBinary64 } from "../../binary64/binary64Operations";

/** TwoProduct, Ogita, Rump and Oishi (2005), algorithm 3.3. */
export function readGjkProductError(a: number, b: number, value: number): number {
  const absA: number = Math.abs(a);
  const absB: number = Math.abs(b);
  // Nonzero terms are multiples of 2^(-450-52) per operand, so the split
  // and residual stay in range here. A NaN residual requests both endpoints.
  if (Math.min(absA, absB) < powBinary64(2, -450) || Math.max(absA, absB) > powBinary64(2, 450))
    return NaN;
  const splitA: number = (powBinary64(2, 27) + 1) * a;
  const splitB: number = (powBinary64(2, 27) + 1) * b;
  const highA: number = splitA - (splitA - a);
  const highB: number = splitB - (splitB - b);
  const lowA: number = a - highA;
  const lowB: number = b - highB;
  return lowA * lowB - (value - highA * highB - lowA * highB - highA * lowB);
}
