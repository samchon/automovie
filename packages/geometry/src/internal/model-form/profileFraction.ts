import { overflowsBinary64 } from "../binary64/overflowsBinary64";

/** A finite interval may span more than the largest representable difference. */
export function profileFraction(at: number, a: number, b: number): number {
  return overflowsBinary64(b - a)
    ? (at / 2 - a / 2) / (b / 2 - a / 2)
    : (at - a) / (b - a);
}
