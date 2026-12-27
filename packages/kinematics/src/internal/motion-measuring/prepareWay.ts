import type { AutoMovieCompilerSide } from "@automovie/interface";

import { GAUSS_LEGENDRE_4 } from "../motion-path/geometry/GAUSS_LEGENDRE_4";
import type { IMeasureOpen } from "./IMeasureOpen";

/**
 * Prepare the sums of some speeds since a begin.
 *
 * Each cut span is adaptively halved during preparation until both full-interval quadrature and
 * the degree-4 Legendre antiderivative residual across its child Gauss-Legendre nodes agree within
 * its share of a quarter of the resolution. Each accepted leaf segment stores its cumulative base
 * and Legendre coefficients so reading at any instant within the prepared cuts evaluates the
 * closed-form antiderivative in O(log S) without running off-knot quadrature.
 *
 * @param props.cuts Seconds at which the speeds are not smooth, in rising order.
 * @param props.whole Seconds over which the error may add up.
 * @param props.resolution Greatest error of a sum over them, four times.
 * @param props.shortest Seconds below which nothing is halved.
 * @returns The sums at a second that does not lie before the begin.
 */
export function prepareWay(props: {
  readonly speeds: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => Sums | IMeasureOpen;
  readonly begun: number;
  readonly cuts: readonly number[];
  readonly whole: number;
  readonly resolution: number;
  readonly shortest: number;
}): (second: number) => Sums | IMeasureOpen {
  const { speeds, begun, cuts, whole: length, resolution, shortest } = props;
  const add = (one: Sums, other: Sums): Sums =>
    one.map((value, index) => value + other[index]!);

  const samplePanel = (start: number, end: number): IPanel | IMeasureOpen => {
    const half: number = (end - start) / 2;
    const nodes: Sums[] = [];
    let sum: Sums | null = null;
    for (let j: number = 0; j < 4; ++j) {
      const speed: Sums | IMeasureOpen = speeds(
        start + half + half * GL4_NODES[j]!,
        "right",
      );
      if ("type" in speed) return speed;
      nodes.push(speed);
      const weight: number = GL4_WEIGHTS[j]! * half;
      const part: Sums = speed.map((one) => weight * one);
      sum = sum === null ? part : add(sum, part);
    }
    return { sum: sum!, nodes };
  };

  const panelWithin = (
    start: number,
    end: number,
    whole: IPanel,
    one: IPanel,
    other: IPanel,
    allowed: number,
  ): boolean => {
    const dim: number = whole.sum.length;
    const halfChild: number = (end - start) / 4;
    for (let i: number = 0; i < dim; ++i) {
      if (Math.abs(one.sum[i]! + other.sum[i]! - whole.sum[i]!) > allowed)
        return false;
      const f0: number = whole.nodes[0]![i]!;
      const f1: number = whole.nodes[1]![i]!;
      const f2: number = whole.nodes[2]![i]!;
      const f3: number = whole.nodes[3]![i]!;
      const c0: number =
        PROJ_0[0]! * f0 + PROJ_0[1]! * f1 + PROJ_0[2]! * f2 + PROJ_0[3]! * f3;
      const c1: number =
        PROJ_1[0]! * f0 + PROJ_1[1]! * f1 + PROJ_1[2]! * f2 + PROJ_1[3]! * f3;
      const c2: number =
        PROJ_2[0]! * f0 + PROJ_2[1]! * f1 + PROJ_2[2]! * f2 + PROJ_2[3]! * f3;
      const c3: number =
        PROJ_3[0]! * f0 + PROJ_3[1]! * f1 + PROJ_3[2]! * f2 + PROJ_3[3]! * f3;
      let residual: number = 0;
      for (let j: number = 0; j < 4; ++j) {
        const w: number = GL4_WEIGHTS[j]!;
        const pL: readonly number[] = CHILD_LEFT_P[j]!;
        const approxL: number =
          c0 * pL[0]! + c1 * pL[1]! + c2 * pL[2]! + c3 * pL[3]!;
        residual += w * Math.abs(one.nodes[j]![i]! - approxL);
        const pR: readonly number[] = CHILD_RIGHT_P[j]!;
        const approxR: number =
          c0 * pR[0]! + c1 * pR[1]! + c2 * pR[2]! + c3 * pR[3]!;
        residual += w * Math.abs(other.nodes[j]![i]! - approxR);
      }
      if (halfChild * residual > allowed) return false;
    }
    return true;
  };

  const refine = (
    start: number,
    end: number,
    whole: IPanel,
    leaves: ILeaf[] | null,
  ): Sums | IMeasureOpen => {
    const middle: number = start + (end - start) / 2;
    const one: IPanel | IMeasureOpen = samplePanel(start, middle);
    if ("type" in one) return one;
    const other: IPanel | IMeasureOpen = samplePanel(middle, end);
    if ("type" in other) return other;
    const allowed: number = (resolution / 4) * ((end - start) / length);
    if (
      end - start <= shortest ||
      !(middle > start && middle < end) ||
      panelWithin(start, end, whole, one, other, allowed)
    ) {
      if (leaves !== null) {
        leaves.push({ start, end: middle, panel: one });
        leaves.push({ start: middle, end, panel: other });
      }
      return add(one.sum, other.sum);
    }
    const left: Sums | IMeasureOpen = refine(start, middle, one, leaves);
    if ("type" in left) return left;
    const right: Sums | IMeasureOpen = refine(middle, end, other, leaves);
    return "type" in right ? right : add(left, right);
  };

  // Build contiguous error-controlled Legendre antiderivative segments across all cuts > begun.
  const segments: ISegment[] = [];
  const orderedCuts: readonly number[] = [...new Set(cuts)]
    .filter((cut) => cut > begun)
    .sort((a, b) => a - b);
  let lastEnd: number = begun;
  let totalSum: Sums | null = null;
  let openFailure: IMeasureOpen | null = null;
  let failedAt: number = Infinity;

  for (const cut of orderedCuts) {
    const first: IPanel | IMeasureOpen = samplePanel(lastEnd, cut);
    if ("type" in first) {
      openFailure = first;
      failedAt = cut;
      break;
    }
    const cutLeaves: ILeaf[] = [];
    const delta: Sums | IMeasureOpen = refine(lastEnd, cut, first, cutLeaves);
    if ("type" in delta) {
      openFailure = delta;
      failedAt = cut;
      break;
    }
    let running: Sums = totalSum ?? first.sum.map(() => 0);
    for (let l: number = 0; l < cutLeaves.length; ++l) {
      const leaf: ILeaf = cutLeaves[l]!;
      const dim: number = leaf.panel.sum.length;
      const c0: Float64Array = new Float64Array(dim);
      const c1: Float64Array = new Float64Array(dim);
      const c2: Float64Array = new Float64Array(dim);
      const c3: Float64Array = new Float64Array(dim);
      for (let i: number = 0; i < dim; ++i) {
        const f0: number = leaf.panel.nodes[0]![i]!;
        const f1: number = leaf.panel.nodes[1]![i]!;
        const f2: number = leaf.panel.nodes[2]![i]!;
        const f3: number = leaf.panel.nodes[3]![i]!;
        c0[i] =
          PROJ_0[0]! * f0 + PROJ_0[1]! * f1 + PROJ_0[2]! * f2 + PROJ_0[3]! * f3;
        c1[i] =
          PROJ_1[0]! * f0 + PROJ_1[1]! * f1 + PROJ_1[2]! * f2 + PROJ_1[3]! * f3;
        c2[i] =
          PROJ_2[0]! * f0 + PROJ_2[1]! * f1 + PROJ_2[2]! * f2 + PROJ_2[3]! * f3;
        c3[i] =
          PROJ_3[0]! * f0 + PROJ_3[1]! * f1 + PROJ_3[2]! * f2 + PROJ_3[3]! * f3;
      }
      segments.push({
        start: leaf.start,
        end: leaf.end,
        base: running,
        c0,
        c1,
        c2,
        c3,
      });
      running = add(running, leaf.panel.sum);
    }
    totalSum = running;
    lastEnd = cut;
  }

  return (second) => {
    if (segments.length > 0 && second >= begun && second <= lastEnd) {
      if (second === begun) return segments[0]!.base;
      if (second === lastEnd) return totalSum!;
      // Binary search for the unique leaf segment containing `second`.
      let low: number = 0;
      let high: number = segments.length - 1;
      while (low < high) {
        const mid: number = (low + high + 1) >> 1;
        if (segments[mid]!.start <= second) low = mid;
        else high = mid - 1;
      }
      const seg: ISegment = segments[low]!;
      if (second === seg.start) return seg.base;
      if (second === seg.end)
        return low + 1 < segments.length ? segments[low + 1]!.base : totalSum!;
      const span: number = seg.end - seg.start;
      const half: number = span / 2;
      const u: number = (2 * (second - seg.start)) / span - 1;
      const u2: number = u * u;
      const b0: number = half * (u + 1);
      const b1: number = half * 0.5 * (u2 - 1);
      const b2: number = half * 0.5 * (u2 * u - u);
      const b3: number = half * 0.125 * (5 * u2 * u2 - 6 * u2 + 1);
      const dim: number = seg.base.length;
      const out: number[] = new Array(dim);
      for (let i: number = 0; i < dim; ++i)
        out[i] =
          seg.base[i]! +
          b0 * seg.c0[i]! +
          b1 * seg.c1[i]! +
          b2 * seg.c2[i]! +
          b3 * seg.c3[i]!;
      return out;
    }
    if (openFailure !== null && second >= failedAt) return openFailure;
    const from: number = second < begun ? begun : lastEnd;
    const base: Sums | null = second < begun ? null : totalSum;
    const first: IPanel | IMeasureOpen = samplePanel(from, second);
    if ("type" in first) return first;
    const delta: Sums | IMeasureOpen = second > from
      ? refine(from, second, first, null)
      : first.sum;
    if ("type" in delta) return delta;
    return base === null ? delta : add(base, delta);
  };
}

/** Four Gauss-Legendre nodes on [-1, 1]. */
const GL4_NODES: readonly number[] = GAUSS_LEGENDRE_4.map(([node]) => node);

/** Four Gauss-Legendre weights on [-1, 1]. */
const GL4_WEIGHTS: readonly number[] = GAUSS_LEGENDRE_4.map(
  ([, weight]) => weight,
);

/** Evaluate Legendre polynomial `P_k(x)` for `k` in `0..3`. */
function legendre(k: number, x: number): number {
  if (k === 0) return 1;
  if (k === 1) return x;
  if (k === 2) return 0.5 * (3 * x * x - 1);
  return 0.5 * (5 * x * x * x - 3 * x);
}

/** Discrete Legendre projection weights `((2k + 1) / 2) * w_j * P_k(x_j)`. */
const PROJ_0: readonly number[] = GL4_NODES.map(
  (x, j) => 0.5 * GL4_WEIGHTS[j]! * legendre(0, x),
);
const PROJ_1: readonly number[] = GL4_NODES.map(
  (x, j) => 1.5 * GL4_WEIGHTS[j]! * legendre(1, x),
);
const PROJ_2: readonly number[] = GL4_NODES.map(
  (x, j) => 2.5 * GL4_WEIGHTS[j]! * legendre(2, x),
);
const PROJ_3: readonly number[] = GL4_NODES.map(
  (x, j) => 3.5 * GL4_WEIGHTS[j]! * legendre(3, x),
);

/** Parent Legendre basis values at the four left-half child Gauss-Legendre nodes. */
const CHILD_LEFT_P: readonly (readonly number[])[] = GL4_NODES.map((x) => {
  const u: number = (x - 1) / 2;
  return [legendre(0, u), legendre(1, u), legendre(2, u), legendre(3, u)];
});

/** Parent Legendre basis values at the four right-half child Gauss-Legendre nodes. */
const CHILD_RIGHT_P: readonly (readonly number[])[] = GL4_NODES.map((x) => {
  const u: number = (x + 1) / 2;
  return [legendre(0, u), legendre(1, u), legendre(2, u), legendre(3, u)];
});

interface IPanel {
  readonly sum: Sums;
  readonly nodes: readonly Sums[];
}

interface ILeaf {
  readonly start: number;
  readonly end: number;
  readonly panel: IPanel;
}

interface ISegment {
  readonly start: number;
  readonly end: number;
  readonly base: Sums;
  readonly c0: Float64Array;
  readonly c1: Float64Array;
  readonly c2: Float64Array;
  readonly c3: Float64Array;
}

type Sums = readonly number[];
