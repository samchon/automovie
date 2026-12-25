import { half } from "./half";
import type { Inverse } from "./types/Inverse";
import { cosBinary64, sinBinary64 } from "../../binary64/binary64Operations";

/**
 * Invert a phase to its nearest-end native parameter.
 *
 * Uses every inverse and normalization operation of `locate`.
 */
export function inverse(
  a: number,
  b: number,
  r: number,
  phi: number,
): Inverse | null {
  if (!(phi >= 0 && phi <= Math.PI / 2)) return null;

  const A: number = a * sinBinary64(phi);
  const B: number = b * cosBinary64(phi);
  const w: number = r / (1 - r);
  const reverse: boolean = phi === Math.PI / 2 || A > B;
  const t: number =
    phi === Math.PI / 2 ? 0 : half(reverse ? B / A : A / B, w);
  const first: number = reverse ? b : a;
  const second: number = reverse ? a : b;
  const scale: number = Math.max(first, second);
  const x: number = first / scale;
  const y: number = second / scale;
  return { t, reverse, first, second, scale, x, y, w };
}
