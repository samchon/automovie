import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieLoftSurfaceJet } from "../../../geometry/loft/IAutoMovieLoftSurfaceJet";
import { constructionPhase } from "../../scalar-arithmetic/scalarArithmetic/constructionPhase";
import type { ILift } from "./ILift";
import { applyLiftFirstOrder } from "./applyLiftFirstOrder";

/**
 * Add the lift `h(s, t) w(s)`, `w = v x u`, and its derivatives to a jet.
 *
 * The lift is quintic where both layers carry its curvatures, with
 * `w' = v' x u + v x u'` and `w'' = v'' x u + 2 v' x u' + v x u''`.
 */
export function lift(
  jet: IAutoMovieLoftSurfaceJet,
  prepared: ILift,
  n: number,
  t: number,
): void {
  // The lift values interpolate over phase as the x block of a section.
  const u: number = constructionPhase(t / (2 * Math.PI), 1) * n;
  const i: number = Math.min(n - 1, Math.floor(u));
  const f: number = u - i;
  const g: number = 1 - f;
  const bw0: number = (g * g * g) / 6;
  const bw1: number = (3 * f * f * f - 6 * f * f + 4) / 6;
  const bw2: number = (-3 * f * f * f + 3 * f * f + 3 * f + 1) / 6;
  const bw3: number = (f * f * f) / 6;
  const bd0: number = -(g * g) / 2;
  const bd1: number = (3 * f * f - 4 * f) / 2;
  const bd2: number = (-3 * f * f + 2 * f + 1) / 2;
  const bd3: number = (f * f) / 2;
  const be0: number = g;
  const be1: number = 3 * f - 2;
  const be2: number = 1 - 3 * f;
  const be3: number = f;
  const j0: number = (i - 1 + n) % n;
  const j1: number = i % n;
  const j2: number = (i + 1) % n;
  const j3: number = (i + 2) % n;
  const scale: number = n / (2 * Math.PI);
  const scale2: number = scale * scale;

  const c0: readonly number[] = prepared.c[0]!;
  const c00: number = c0[j0]!;
  const c01: number = c0[j1]!;
  const c02: number = c0[j2]!;
  const c03: number = c0[j3]!;
  const h0Value: number = bw0 * c00 + bw1 * c01 + bw2 * c02 + bw3 * c03;
  const h0Phase: number =
    (bd0 * c00 + bd1 * c01 + bd2 * c02 + bd3 * c03) * scale;
  const h0Phase2: number =
    (be0 * c00 + be1 * c01 + be2 * c02 + be3 * c03) * scale2;

  const c1: readonly number[] = prepared.c[1]!;
  const c10: number = c1[j0]!;
  const c11: number = c1[j1]!;
  const c12: number = c1[j2]!;
  const c13: number = c1[j3]!;
  const h1Value: number = bw0 * c10 + bw1 * c11 + bw2 * c12 + bw3 * c13;
  const h1Phase: number =
    (bd0 * c10 + bd1 * c11 + bd2 * c12 + bd3 * c13) * scale;

  const c2: readonly number[] = prepared.c[2]!;
  const h2Value: number =
    bw0 * c2[j0]! + bw1 * c2[j1]! + bw2 * c2[j2]! + bw3 * c2[j3]!;

  const [w0, w1, w2] = prepared.directions as [
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
  ];
  applyLiftFirstOrder(jet, w0, w1, h0Value, h1Value, h0Phase);
  const twoH1: number = 2 * h1Value;
  const jss: AutoMovieVector3Tuple = jet.ss;
  const jst: AutoMovieVector3Tuple = jet.st;
  const jtt: AutoMovieVector3Tuple = jet.tt;
  jet.ss = [
    0 + jss[0] + w0[0] * h2Value + w1[0] * twoH1 + w2[0] * h0Value,
    0 + jss[1] + w0[1] * h2Value + w1[1] * twoH1 + w2[1] * h0Value,
    0 + jss[2] + w0[2] * h2Value + w1[2] * twoH1 + w2[2] * h0Value,
  ];
  jet.st = [
    0 + jst[0] + w0[0] * h1Phase + w1[0] * h0Phase,
    0 + jst[1] + w0[1] * h1Phase + w1[1] * h0Phase,
    0 + jst[2] + w0[2] * h1Phase + w1[2] * h0Phase,
  ];
  jet.tt = [
    0 + jtt[0] + w0[0] * h0Phase2,
    0 + jtt[1] + w0[1] * h0Phase2,
    0 + jtt[2] + w0[2] * h0Phase2,
  ];
}
