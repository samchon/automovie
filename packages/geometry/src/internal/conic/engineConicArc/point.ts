import { half } from "./half";
import { cosBinary64, sinBinary64 } from "../../binary64/binary64Operations";

/** Read the point at a phase, without tangent or polar derivatives. */
export function point(
  a: number,
  b: number,
  r: number,
  phi: number,
): readonly [number, number] | null {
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
  const gauge: number = Math.max(Math.abs(x), Math.abs(y));
  const gx: number = x / gauge;
  const gy: number = y / gauge;
  const s: number = 1 - t;
  const middle: number = 2 * w * t * s;
  const left: number = s * s + middle;
  const right: number = middle + t * t;
  const denominator: number = left + t * t;
  const px: number = (((gx * left) / denominator) * gauge) * scale;
  const py: number = (((gy * right) / denominator) * gauge) * scale;
  return reverse ? [py, px] : [px, py];
}
