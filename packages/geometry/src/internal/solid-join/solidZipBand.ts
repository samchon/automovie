import type { IAutoMovieSolidZip } from "@automovie/interface";

import { SOLID_ZIP_TWO_PI } from "./SOLID_ZIP_TWO_PI";
import { solidZipIncreasing } from "./solidZipIncreasing";

export function solidZipBand(
  a: IAutoMovieSolidZip.ISequence,
  b: IAutoMovieSolidZip.ISequence,
): [number, number, number][] {
  const x: IAutoMovieSolidZip.ISequence = solidZipIncreasing(a);
  const y: IAutoMovieSolidZip.ISequence = solidZipIncreasing(b);
  const n: number = x.vertices.length;
  const m: number = y.vertices.length;

  // Both from a common start: y begins at its first vertex past x's start.
  const out: [number, number, number][] = [];
  let i: number = 0;
  let j: number = 0;
  /** Read x's unwrapped angle at index `k`. */
  function ax(k: number): number {
    return x.angles[k % n]! + Math.floor(k / n) * SOLID_ZIP_TWO_PI;
  }
  /** Read y's unwrapped angle at index `k`. */
  function ay(k: number): number {
    return y.angles[k % m]! + Math.floor(k / m) * SOLID_ZIP_TWO_PI;
  }
  while (i < n || j < m) {
    const advanceX: boolean =
      j >= m || (i < n && ax(i + 1) - ay(j) <= ay(j + 1) - ax(i));
    if (advanceX) {
      out.push([
        x.vertices[i % n]!,
        x.vertices[(i + 1) % n]!,
        y.vertices[j % m]!,
      ]);
      i++;
    } else {
      out.push([
        x.vertices[i % n]!,
        y.vertices[(j + 1) % m]!,
        y.vertices[j % m]!,
      ]);
      j++;
    }
  }
  return out;
}
