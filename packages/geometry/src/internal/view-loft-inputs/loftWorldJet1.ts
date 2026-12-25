import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Transform a local section position and first partials `(p, s, t)` into world
 * coordinates using the exact floating-point order of `loftWorldJet`.
 */
export function loftWorldJet1(
  localP: readonly [number, number],
  localS: readonly [number, number],
  localT: readonly [number, number],
  f0: readonly number[],
  f1: readonly number[],
): {
  p: AutoMovieVector3Tuple;
  s: AutoMovieVector3Tuple;
  t: AutoMovieVector3Tuple;
} {
  const lp0: number = localP[0];
  const lp1: number = localP[1];
  const ls0: number = localS[0];
  const ls1: number = localS[1];
  const lt0: number = localT[0];
  const lt1: number = localT[1];
  const p: AutoMovieVector3Tuple = [0, 0, 0];
  const ds: AutoMovieVector3Tuple = [0, 0, 0];
  const dt: AutoMovieVector3Tuple = [0, 0, 0];
  for (let k: number = 0; k < 3; k++) {
    const u0: number = f0[3 + k]!;
    const u1: number = f1[3 + k]!;
    const w0: number = f0[6 + k]!;
    const w1: number = f1[6 + k]!;

    const p0: number = u0 * lp0;
    const p1: number = w0 * lp1;
    if (
      p0 === Infinity ||
      p0 === -Infinity ||
      p1 === Infinity ||
      p1 === -Infinity
    )
      throw new Error(OVERFLOW_MESSAGE);
    let acc: number = f0[k]! + p0;
    if (acc === Infinity || acc === -Infinity)
      throw new Error(OVERFLOW_MESSAGE);
    acc += p1;
    if (acc === Infinity || acc === -Infinity)
      throw new Error(OVERFLOW_MESSAGE);
    p[k] = acc;

    const s0: number = u0 * ls0;
    const s1: number = u1 * lp0;
    const s2: number = w0 * ls1;
    const s3: number = w1 * lp1;
    if (
      s0 === Infinity ||
      s0 === -Infinity ||
      s1 === Infinity ||
      s1 === -Infinity ||
      s2 === Infinity ||
      s2 === -Infinity ||
      s3 === Infinity ||
      s3 === -Infinity
    )
      throw new Error(OVERFLOW_MESSAGE);
    acc = f1[k]! + s0;
    if (acc === Infinity || acc === -Infinity)
      throw new Error(OVERFLOW_MESSAGE);
    acc += s1;
    if (acc === Infinity || acc === -Infinity)
      throw new Error(OVERFLOW_MESSAGE);
    acc += s2;
    if (acc === Infinity || acc === -Infinity)
      throw new Error(OVERFLOW_MESSAGE);
    acc += s3;
    if (acc === Infinity || acc === -Infinity)
      throw new Error(OVERFLOW_MESSAGE);
    ds[k] = acc;

    const t0: number = u0 * lt0;
    const t1: number = w0 * lt1;
    if (
      t0 === Infinity ||
      t0 === -Infinity ||
      t1 === Infinity ||
      t1 === -Infinity
    )
      throw new Error(OVERFLOW_MESSAGE);
    acc = t0 + t1;
    if (acc === Infinity || acc === -Infinity)
      throw new Error(OVERFLOW_MESSAGE);
    dt[k] = acc;
  }
  return { p, s: ds, t: dt };
}

const OVERFLOW_MESSAGE: string = "The world total2 overflows binary64.";
