import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieLoftSectionJet } from "../../geometry/loft/IAutoMovieLoftSectionJet";
import type { IAutoMovieLoftSurfaceJet } from "../../geometry/loft/IAutoMovieLoftSurfaceJet";
import { loftWorldJet1 } from "./loftWorldJet1";

export function loftWorldJet(
  local: IAutoMovieLoftSectionJet,
  f: number[][],
): IAutoMovieLoftSurfaceJet {
  const f0: number[] = f[0]!;
  const f1: number[] = f[1]!;
  const f2: number[] = f[2]!;
  const first: {
    p: AutoMovieVector3Tuple;
    s: AutoMovieVector3Tuple;
    t: AutoMovieVector3Tuple;
  } = loftWorldJet1(local.p, local.s, local.t, f0, f1);
  const lp0: number = local.p[0];
  const lp1: number = local.p[1];
  const ls0: number = local.s[0];
  const ls1: number = local.s[1];
  const lt0: number = local.t[0];
  const lt1: number = local.t[1];
  const lss0: number = local.ss[0];
  const lss1: number = local.ss[1];
  const lst0: number = local.st[0];
  const lst1: number = local.st[1];
  const ltt0: number = local.tt[0];
  const ltt1: number = local.tt[1];
  const dss: AutoMovieVector3Tuple = [0, 0, 0];
  const dst: AutoMovieVector3Tuple = [0, 0, 0];
  const dtt: AutoMovieVector3Tuple = [0, 0, 0];
  for (let k: number = 0; k < 3; k++) {
    const u0: number = f0[3 + k]!;
    const u1: number = f1[3 + k]!;
    const u2: number = f2[3 + k]!;
    const w0: number = f0[6 + k]!;
    const w1: number = f1[6 + k]!;
    const w2: number = f2[6 + k]!;

    const twoU1: number = 2 * u1;
    const twoW1: number = 2 * w1;
    if (
      twoU1 === Infinity ||
      twoU1 === -Infinity ||
      twoW1 === Infinity ||
      twoW1 === -Infinity
    )
      throw new Error(OVERFLOW_MESSAGE);
    const a0: number = u0 * lss0;
    const a1: number = twoU1 * ls0;
    const a2: number = u2 * lp0;
    const a3: number = w0 * lss1;
    const a4: number = twoW1 * ls1;
    const a5: number = w2 * lp1;
    if (
      a0 === Infinity ||
      a0 === -Infinity ||
      a1 === Infinity ||
      a1 === -Infinity ||
      a2 === Infinity ||
      a2 === -Infinity ||
      a3 === Infinity ||
      a3 === -Infinity ||
      a4 === Infinity ||
      a4 === -Infinity ||
      a5 === Infinity ||
      a5 === -Infinity
    )
      throw new Error(OVERFLOW_MESSAGE);
    let acc: number = f2[k]! + a0;
    if (acc === Infinity || acc === -Infinity)
      throw new Error(OVERFLOW_MESSAGE);
    acc += a1;
    if (acc === Infinity || acc === -Infinity)
      throw new Error(OVERFLOW_MESSAGE);
    acc += a2;
    if (acc === Infinity || acc === -Infinity)
      throw new Error(OVERFLOW_MESSAGE);
    acc += a3;
    if (acc === Infinity || acc === -Infinity)
      throw new Error(OVERFLOW_MESSAGE);
    acc += a4;
    if (acc === Infinity || acc === -Infinity)
      throw new Error(OVERFLOW_MESSAGE);
    acc += a5;
    if (acc === Infinity || acc === -Infinity)
      throw new Error(OVERFLOW_MESSAGE);
    dss[k] = acc;

    const b0: number = u0 * lst0;
    const b1: number = u1 * lt0;
    const b2: number = w0 * lst1;
    const b3: number = w1 * lt1;
    if (
      b0 === Infinity ||
      b0 === -Infinity ||
      b1 === Infinity ||
      b1 === -Infinity ||
      b2 === Infinity ||
      b2 === -Infinity ||
      b3 === Infinity ||
      b3 === -Infinity
    )
      throw new Error(OVERFLOW_MESSAGE);
    acc = b0 + b1;
    if (acc === Infinity || acc === -Infinity)
      throw new Error(OVERFLOW_MESSAGE);
    acc += b2;
    if (acc === Infinity || acc === -Infinity)
      throw new Error(OVERFLOW_MESSAGE);
    acc += b3;
    if (acc === Infinity || acc === -Infinity)
      throw new Error(OVERFLOW_MESSAGE);
    dst[k] = acc;

    const c0: number = u0 * ltt0;
    const c1: number = w0 * ltt1;
    if (
      c0 === Infinity ||
      c0 === -Infinity ||
      c1 === Infinity ||
      c1 === -Infinity
    )
      throw new Error(OVERFLOW_MESSAGE);
    acc = c0 + c1;
    if (acc === Infinity || acc === -Infinity)
      throw new Error(OVERFLOW_MESSAGE);
    dtt[k] = acc;
  }
  return {
    p: first.p,
    s: first.s,
    t: first.t,
    ss: dss,
    st: dst,
    tt: dtt,
  };
}

const OVERFLOW_MESSAGE: string = "The world total2 overflows binary64.";
