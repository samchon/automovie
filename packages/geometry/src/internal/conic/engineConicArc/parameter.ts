import { weight } from "../engineConicArcField/weight";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { half } from "./half";
import { cosBinary64, sinBinary64 } from "../../binary64/binary64Operations";

/** Native parameter of the ray at angle `phi` in `[0, π/2]`. */
export function parameter(
  a: number,
  b: number,
  r: number,
  phi: number,
): number {
  if (phi === 0) return 0;
  if (phi === Math.PI / 2) return 1;
  const A: number = a * sinBinary64(phi);
  const B: number = b * cosBinary64(phi);
  const w: number = weight(NUMBER, r);
  return A <= B ? half(A / B, w) : 1 - half(B / A, w);
}
