import {
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  scaleMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { encloseUnitPolynomialRoots } from "../exact-polynomials/solveUnitPolynomialRoots";
import type { AnalyticCenterPath } from "./AnalyticCenterPath";
import type { Cubic } from "./Cubic";
import type { FractionVector } from "./FractionVector";
import type { IHermiteCell } from "./IHermiteCell";
import type { IPolynomialEntry } from "./IPolynomialEntry";
import type { Scalar } from "./Scalar";
import { difference } from "./difference";
import { dot } from "./dot";
import { firstEndingAfter } from "./firstEndingAfter";
import { restrictCenter } from "./restrictCenter";

/** Certifies the zero set of the relative Hermite sphere gap at path bind. */
export function preparePolynomialEntries(
  a: AnalyticCenterPath,
  b: AnalyticCenterPath,
  start: number,
  end: number,
  radiusSquare: Scalar,
): readonly IPolynomialEntry[] {
  if (start >= end) return [];
  const left: readonly IHermiteCell[] =
    a.type === "polynomial-translation" ? a.cells : [];
  const right: readonly IHermiteCell[] =
    b.type === "polynomial-translation" ? b.cells : [];
  let i: number = firstEndingAfter(left, start);
  let j: number = firstEndingAfter(right, start);
  const entries: IPolynomialEntry[] = [];
  function contact(after: number): IPolynomialEntry["contact"] {
    return after < 0 ? "crossing" : after > 0 ? "tangent" : "touch";
  }
  for (let from: number = start; from < end; ) {
    const to: number = Math.min(left[i]?.end ?? end, right[j]?.end ?? end, end);
    const epoch: Scalar = toMotionKeyFraction(from);
    const duration: Scalar = subtractMotionKeyFractions(
      toMotionKeyFraction(to),
      epoch,
    );
    const p: Cubic = restrictCenter(a, left[i], from, epoch, duration);
    const q: Cubic = restrictCenter(b, right[j], from, epoch, duration);
    const delta: readonly FractionVector[] = q.map(
      (v: FractionVector, k: number): FractionVector => difference(v, p[k]!),
    );
    const squaredGap: Scalar[] = new Array<Scalar>(7).fill(MOTION_KEY_ZERO);
    squaredGap[0] = scaleMotionKeyFraction(radiusSquare, -1n);
    for (const [m, v] of delta.entries())
      for (let n: number = m; n < delta.length; ++n) {
        const term: Scalar = dot(v, delta[n]!);
        squaredGap[m + n] = addMotionKeyFractions(
          squaredGap[m + n]!,
          m === n ? term : scaleMotionKeyFraction(term, 2n),
        );
      }
    const roots = encloseUnitPolynomialRoots(
      squaredGap,
      from,
      to,
      epoch,
      duration,
    );
    // The right cell owns a shared knot, including a sustained zero cell.
    if (roots.atStart === 0)
      entries.push({
        start: from,
        end: from,
        contact: contact(roots.afterStart),
      });
    for (const root of roots.interior)
      entries.push({
        start: root.start,
        end: root.end,
        contact: root.count === 1 ? contact(root.after) : "resolution",
      });
    if (to === end && roots.atEnd === 0)
      entries.push({ start: to, end: to, contact: "touch" });
    if (left[i]?.end === to) ++i;
    if (right[j]?.end === to) ++j;
    from = to;
  }
  return entries;
}
