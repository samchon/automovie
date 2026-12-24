
import { GAUSS_LEGENDRE_8_NODES } from "../../numeric-integration/GAUSS_LEGENDRE_8_NODES";
import { GAUSS_LEGENDRE_8_WEIGHTS } from "../../numeric-integration/GAUSS_LEGENDRE_8_WEIGHTS";
import { endLength } from "./endLength";
import type { IAutoMovieViewSection } from "../../../geometry/loft/IAutoMovieViewSection";

const MAX_DEPTH: number = 24;
const STACK_SLOTS: number = MAX_DEPTH + 1;

/** Measure native-piece arclength in an optional diagonal axis-scale metric. */
export function length(
  section: Pick<IAutoMovieViewSection.ISection, "conics">,
  axisScale: readonly [number, number] = [1, 1],
  tolerance: number = 1e-7,
): number | null {
  if (section.conics.failure !== null) return null;
  if (
    axisScale.some((value: number): boolean => value === 0) ||
    tolerance <= 0
  )
    return null;
  const scale: readonly [number, number] = [
    Math.abs(axisScale[0]),
    Math.abs(axisScale[1]),
  ];
  const domainAnchors: number[][] = [];
  const domainA: number[] = [];
  const domainB: number[] = [];
  const domainW: number[] = [];
  let total: number = 0;
  for (let q: number = 0; q < section.conics.quarters.length; ++q) {
    const arc = section.conics.quarters[q]!;
    // These coefficients scale the existing velocity only; no source preparation reads them.
    const d0: number = arc.extents[0] * scale[q % 2]!;
    const d1: number = arc.extents[1] * scale[(q + 1) % 2]!;
    if (d0 <= 0 || d1 <= 0) return null;
    if (arc.start !== null) {
      const measured: number | null = endLength(arc.start, tolerance / 16, [
        scale[q % 2]!,
        scale[(q + 1) % 2]!,
      ]);
      if (measured === null) return null;
      total += measured;
    }
    if (arc.end !== null) {
      const measured: number | null = endLength(arc.end, tolerance / 16, [
        scale[(q + 1) % 2]!,
        scale[q % 2]!,
      ]);
      if (measured === null) return null;
      total += measured;
    }

    const w: number = arc.shoulder / (1 - arc.shoulder);
    // The quadrature node's absolute rounding near t=1 becomes a relative
    // O(epsilon*w) error in 1-t on a w-weight boundary layer. Reflect before
    // forming nodes, retaining each end's native distance directly instead.
    const parameters: readonly number[] = arc.parameters;
    for (let rev: number = 0; rev < 2; ++rev) {
      const reverse: boolean = rev === 1;
      const lo: number = (reverse ? arc.end : arc.start)?.native ?? 0;
      const anchors: number[] = [lo];
      for (let k: number = 0; k < parameters.length; ++k) {
        const raw: number = parameters[k]!;
        const t: number = reverse ? 1 - raw : raw;
        if (t > lo && t < 0.5) anchors.push(t);
      }
      if (anchors.length > 2) {
        const interior: number[] = anchors.slice(1).sort(
          (x: number, y: number): number => x - y,
        );
        anchors.length = 1;
        for (let k: number = 0; k < interior.length; ++k)
          anchors.push(interior[k]!);
      }
      anchors.push(0.5);
      domainAnchors.push(anchors);
      domainA.push(reverse ? d1 : d0);
      domainB.push(reverse ? d0 : d1);
      domainW.push(w);
    }
  }
  const stackA: Float64Array = new Float64Array(STACK_SLOTS);
  const stackB: Float64Array = new Float64Array(STACK_SLOTS);
  const stackCoarse: Float64Array = new Float64Array(STACK_SLOTS);
  const stackTol: Float64Array = new Float64Array(STACK_SLOTS);
  const stackDepth: Int32Array = new Int32Array(STACK_SLOTS);
  const domainCount: number = domainAnchors.length;
  // Equal metric coefficients and cuts define the same adaptive panels.
  // Replay each accepted term in order and charge the same visit budget.
  const repeated: number[][] = [];
  const repeatOf: number[] = [];
  const costs: number[] = [];
  for (let i: number = 0; i < domainCount; ++i) {
    const cuts: number[] = domainAnchors[i]!;
    for (let j: number = 0; j < i; ++j) {
      if (domainA[i] !== domainA[j] || domainB[i] !== domainB[j] ||
          domainW[i] !== domainW[j] || cuts.length !== domainAnchors[j]!.length ||
          !cuts.every((x: number, k: number): boolean => x === domainAnchors[j]![k])) continue;
      repeated[j] ??= [];
      repeatOf[i] = j;
      break;
    }
  }
  let visits: number = 0;
  for (let dIdx: number = 0; dIdx < domainCount; ++dIdx) {
    const prior: number | undefined = repeatOf[dIdx];
    if (prior !== undefined) {
      visits += costs[prior]!;
      if (visits > 8192) return null;
      for (const term of repeated[prior]!) total += term;
      continue;
    }
    const terms: number[] | undefined = repeated[dIdx];
    const before: number = visits;
    const anchors: number[] = domainAnchors[dIdx]!;
    const aCoeff: number = domainA[dIdx]!;
    const bCoeff: number = domainB[dIdx]!;
    const w: number = domainW[dIdx]!;
    const spanCount: number = anchors.length - 1;
    const baseTol: number = tolerance / 2 / (domainCount * spanCount);
    for (let i: number = 1; i < anchors.length; ++i) {
      const a: number = anchors[i - 1]!;
      const b: number = anchors[i]!;
      if (b <= a) return null;
      stackA[0] = a;
      stackB[0] = b;
      stackCoarse[0] = conicSpeedPanel(aCoeff, bCoeff, w, a, b);
      stackTol[0] = baseTol;
      stackDepth[0] = 0;
      let sp: number = 1;
      while (sp > 0) {
        if (++visits > 8192) return null;
        --sp;
        const curA: number = stackA[sp]!;
        const curB: number = stackB[sp]!;
        const curCoarse: number = stackCoarse[sp]!;
        const curTol: number = stackTol[sp]!;
        const curDepth: number = stackDepth[sp]!;
        const middle: number = (curA + curB) / 2;
        const left: number = conicSpeedPanel(aCoeff, bCoeff, w, curA, middle);
        const right: number = conicSpeedPanel(aCoeff, bCoeff, w, middle, curB);
        const fine: number = left + right;
        const floor: number =
          64 *
          Number.EPSILON *
          (Math.abs(curCoarse) + Math.abs(left) + Math.abs(right));
        if (Math.abs(fine - curCoarse) <= Math.max(curTol, floor)) {
          total += fine;
          terms?.push(fine);
        } else {
          if (curDepth >= MAX_DEPTH || middle === curA || middle === curB)
            return null;
          const nextTol: number = curTol / 2;
          const nextDepth: number = curDepth + 1;
          stackA[sp] = middle;
          stackB[sp] = curB;
          stackCoarse[sp] = right;
          stackTol[sp] = nextTol;
          stackDepth[sp] = nextDepth;
          stackA[sp + 1] = curA;
          stackB[sp + 1] = middle;
          stackCoarse[sp + 1] = left;
          stackTol[sp + 1] = nextTol;
          stackDepth[sp + 1] = nextDepth;
          sp += 2;
        }
      }
    }
    if (terms !== undefined) costs[dIdx] = visits - before;
  }
  return total > 0 ? total : null;
}

/** Evaluate one 8-point Gauss-Legendre panel directly on scalar conic velocity. */
function conicSpeedPanel(
  aCoeff: number,
  bCoeff: number,
  w: number,
  a: number,
  b: number,
): number {
  const half: number = (b - a) / 2;
  const middle: number = (a + b) / 2;
  const twoA: number = 2 * aCoeff;
  const twoB: number = 2 * bCoeff;
  const twoW: number = 2 * w;
  let sum: number = 0;
  for (let i: number = 0; i < GAUSS_LEGENDRE_8_NODES.length; ++i) {
    const t: number = middle + GAUSS_LEGENDRE_8_NODES[i]! * half;
    const s: number = 1 - t;
    const denominator: number = s * s + twoW * t * s + t * t;
    const vx: number =
      ((twoA * t * (s + w * t)) / denominator) / denominator;
    const vy: number =
      ((twoB * s * (t + w * s)) / denominator) / denominator;
    const absVx: number = vx < 0 ? -vx : vx;
    const absVy: number = vy < 0 ? -vy : vy;
    const maxV: number = absVx > absVy ? absVx : absVy;
    const speed: number =
      maxV > 1e-150 && maxV < 1e150
        ? Math.sqrt(vx * vx + vy * vy)
        : Math.hypot(vx, vy);
    sum += GAUSS_LEGENDRE_8_WEIGHTS[i]! * speed;
  }
  return half * sum;
}
