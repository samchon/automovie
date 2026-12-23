
import { constructionPhase } from "../../scalar-arithmetic/scalarArithmetic/constructionPhase";
import type { IControls } from "./IControls";
import type { IAutoMovieLoftSectionJet } from "../../../geometry/loft/IAutoMovieLoftSectionJet";

/** Read a section's local 2-jet at phase `t` from the basis controls. */
export function section(
  controls: IControls,
  n: number,
  t: number,
): IAutoMovieLoftSectionJet {
  const u: number = constructionPhase(t / (2 * Math.PI), 1) * n;
  const i: number = Math.min(n - 1, Math.floor(u));
  const f: number = u - i;
  const g: number = 1 - f;
  const w0: number = (g * g * g) / 6;
  const w1: number = (3 * f * f * f - 6 * f * f + 4) / 6;
  const w2: number = (-3 * f * f * f + 3 * f * f + 3 * f + 1) / 6;
  const w3: number = (f * f * f) / 6;
  const d0: number = -(g * g) / 2;
  const d1: number = (3 * f * f - 4 * f) / 2;
  const d2: number = (-3 * f * f + 2 * f + 1) / 2;
  const d3: number = (f * f) / 2;
  const e0: number = g;
  const e1: number = 3 * f - 2;
  const e2: number = 1 - 3 * f;
  const e3: number = f;
  const j0: number = (i - 1 + n) % n;
  const j1: number = i % n;
  const j2: number = (i + 1) % n;
  const j3: number = (i + 2) % n;
  const zj0: number = n + j0;
  const zj1: number = n + j1;
  const zj2: number = n + j2;
  const zj3: number = n + j3;
  const scale: number = n / (2 * Math.PI);
  const scale2: number = scale * scale;

  const c0: readonly number[] = controls.c[0]!;
  const c0x0: number = c0[j0]!;
  const c0x1: number = c0[j1]!;
  const c0x2: number = c0[j2]!;
  const c0x3: number = c0[j3]!;
  const c0z0: number = c0[zj0]!;
  const c0z1: number = c0[zj1]!;
  const c0z2: number = c0[zj2]!;
  const c0z3: number = c0[zj3]!;

  const c1: readonly number[] = controls.c[1]!;
  const c1x0: number = c1[j0]!;
  const c1x1: number = c1[j1]!;
  const c1x2: number = c1[j2]!;
  const c1x3: number = c1[j3]!;
  const c1z0: number = c1[zj0]!;
  const c1z1: number = c1[zj1]!;
  const c1z2: number = c1[zj2]!;
  const c1z3: number = c1[zj3]!;

  const c2: readonly number[] = controls.c[2]!;
  return {
    p: [
      w0 * c0x0 + w1 * c0x1 + w2 * c0x2 + w3 * c0x3,
      w0 * c0z0 + w1 * c0z1 + w2 * c0z2 + w3 * c0z3,
    ],
    s: [
      w0 * c1x0 + w1 * c1x1 + w2 * c1x2 + w3 * c1x3,
      w0 * c1z0 + w1 * c1z1 + w2 * c1z2 + w3 * c1z3,
    ],
    t: [
      (d0 * c0x0 + d1 * c0x1 + d2 * c0x2 + d3 * c0x3) * scale,
      (d0 * c0z0 + d1 * c0z1 + d2 * c0z2 + d3 * c0z3) * scale,
    ],
    ss: [
      w0 * c2[j0]! + w1 * c2[j1]! + w2 * c2[j2]! + w3 * c2[j3]!,
      w0 * c2[zj0]! + w1 * c2[zj1]! + w2 * c2[zj2]! + w3 * c2[zj3]!,
    ],
    st: [
      (d0 * c1x0 + d1 * c1x1 + d2 * c1x2 + d3 * c1x3) * scale,
      (d0 * c1z0 + d1 * c1z1 + d2 * c1z2 + d3 * c1z3) * scale,
    ],
    tt: [
      (e0 * c0x0 + e1 * c0x1 + e2 * c0x2 + e3 * c0x3) * scale2,
      (e0 * c0z0 + e1 * c0z1 + e2 * c0z2 + e3 * c0z3) * scale2,
    ],
  };
}
