import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanConicSection,
  IAutoMovieViewChain,
} from "@automovie/interface";

import { humanConicSectionAround } from "./humanConicSectionAround";
import { humanConicSectionFeatured } from "./humanConicSectionFeatured";
import { humanConicSectionFrame } from "./humanConicSectionFrame";
import { humanConicSectionMeet } from "./humanConicSectionMeet";
import { humanConicSectionOffsets } from "./humanConicSectionOffsets";
import { humanConicSectionResolve } from "./humanConicSectionResolve";
import { humanConicSectionUnits } from "./humanConicSectionUnits";
import { humanConicSectionUnplace } from "./humanConicSectionUnplace";

/**
 * Converts base fields to the featured layout without changing the curve.
 *
 * Inserted features divide the arc after their assigned anchor by equal
 * projected steps on their frame chord. Freed medians retain their points
 * and tangents. Arc pieces use rational quadratic de Casteljau subdivision
 * (Farin, Curves and Surfaces for CAGD).
 */
export function humanConicSectionConvert(
  values: readonly number[],
  base: IAutoMovieHumanConicSection.ILayout,
  runs: readonly IAutoMovieHumanConicSection.IFeatureRun[],
  freed: readonly number[] = [],
): number[] {
  const target: IAutoMovieHumanConicSection.ILayout = humanConicSectionFeatured(
    base,
    runs,
    freed,
  );
  const chain: IAutoMovieViewChain.IInput = humanConicSectionResolve(
    values,
    base,
  ).input;
  const K: number = base.anchors.length;
  const arcs: number = base.mirror ? K - 1 : K;
  // The base arc `k` as homogeneous controls: its ends, and the meeting of their tangents weighted by the arc's middle weight.
  function controls(
    k: number,
  ): IConvertControlsResult {
    const p0: AutoMovieVector2Tuple = chain.points[
      k
    ] as AutoMovieVector2Tuple;
    const p2: AutoMovieVector2Tuple = chain.points[
      (k + 1) % chain.points.length
    ] as AutoMovieVector2Tuple;
    const rho: number = chain.shoulders[k]!;
    return {
      p: [
        p0,
        humanConicSectionMeet(
          p0,
          chain.tangents[k] as AutoMovieVector2Tuple,
          p2,
          chain.tangents[
            (k + 1) % chain.points.length
          ] as AutoMovieVector2Tuple,
        ),
        p2,
      ],
      w: rho / (1 - rho),
    };
  }
  // The blossom of the arc's homogeneous quadratic at (s, t): a weighted point.
  function blossom(
    k: number,
    s: number,
    t: number,
  ): IConvertBlossomResult {
    const { p, w } = controls(k);
    const b0: number = (1 - s) * (1 - t),
      b1: number = ((1 - s) * t + s * (1 - t)) * w,
      b2: number = s * t;
    const weight: number = b0 + b1 + b2;
    return {
      x: [
        (b0 * p[0][0] + b1 * p[1][0] + b2 * p[2][0]) / weight,
        (b0 * p[0][1] + b1 * p[1][1] + b2 * p[2][1]) / weight,
      ],
      weight,
    };
  }
  // The point and the heading of travel on arc `k` at `t`.
  function at(
    k: number,
    t: number,
  ): IConvertAtResult {
    const { p, w } = controls(k);
    const point: AutoMovieVector2Tuple = blossom(k, t, t).x;
    // The derivative of the rational curve: (N' D - N D') / D^2, whose direction is that of N' D - N D'.
    const D: number = (1 - t) ** 2 + 2 * t * (1 - t) * w + t * t;
    const dD: number = -2 * (1 - t) + 2 * (1 - 2 * t) * w + 2 * t;
    const N: AutoMovieVector2Tuple = [
      (1 - t) ** 2 * p[0][0] +
        2 * t * (1 - t) * w * p[1][0] +
        t * t * p[2][0],
      (1 - t) ** 2 * p[0][1] +
        2 * t * (1 - t) * w * p[1][1] +
        t * t * p[2][1],
    ];
    const dN: AutoMovieVector2Tuple = [
      -2 * (1 - t) * p[0][0] +
        2 * (1 - 2 * t) * w * p[1][0] +
        2 * t * p[2][0],
      -2 * (1 - t) * p[0][1] +
        2 * (1 - 2 * t) * w * p[1][1] +
        2 * t * p[2][1],
    ];
    const d: AutoMovieVector2Tuple = [
      dN[0] * D - N[0] * dD,
      dN[1] * D - N[1] * dD,
    ];
    return { point, heading: Math.atan2(d[1], d[0]) };
  }
  // Each target anchor as a base arc and a rational parameter on it (an end of an arc for a base anchor).
  const placed: IConvertPlacedItem[] = [];
  // The frame chord of a run inserted on base arc `k`: the extremes either side of it in the base (`frame` on the base layout).
  function chordOf(
    k: number,
  ): [AutoMovieVector2Tuple, AutoMovieVector2Tuple] {
    function extreme(j: number): boolean {
      return ["u", "v"].includes(base.anchors[(j + K) % K]!.kind);
    }
    const before: number = humanConicSectionAround(
      k,
      K,
      -1,
      extreme,
      "featured",
    );
    const after: number = humanConicSectionAround(
      (k + 1) % K,
      K,
      1,
      extreme,
      "featured",
    );
    return [
      chain.points[before] as AutoMovieVector2Tuple,
      chain.points[after] as AutoMovieVector2Tuple,
    ];
  }
  base.anchors.forEach(
    (_: IAutoMovieHumanConicSection.IAnchor, k: number): void => {
      placed.push({ arc: Math.min(k, arcs - 1), t: k < arcs ? 0 : 1 });
      const n: number = runs
        .filter(
          (r: IAutoMovieHumanConicSection.IFeatureRun): boolean =>
            r.after === k,
        )
        .reduce(
          (sum: number, r: IAutoMovieHumanConicSection.IFeatureRun): number =>
            sum + r.anchors.length,
          0,
        );
      if (n === 0) return;
      const [c0, c1]: [AutoMovieVector2Tuple, AutoMovieVector2Tuple] =
        chordOf(k);
      const d: AutoMovieVector2Tuple = [c1[0] - c0[0], c1[1] - c0[1]];
      function project(t: number): number {
        const q: AutoMovieVector2Tuple = blossom(k, t, t).x;
        return (
          ((q[0] - c0[0]) * d[0] + (q[1] - c0[1]) * d[1]) /
          (d[0] * d[0] + d[1] * d[1] || 1)
        );
      }
      const [s0, s1]: [number, number] = [project(0), project(1)];
      for (let j: number = 1; j <= n; ++j) {
        const target: number = s0 + ((s1 - s0) * j) / (n + 1);
        let lo: number = 0,
          hi: number = 1;
        for (let i: number = 0; i < 60; ++i) {
          const mid: number = (lo + hi) / 2;
          if ((project(mid) - target) * Math.sign(s1 - s0) < 0) lo = mid;
          else hi = mid;
        }
        placed.push({ arc: k, t: (lo + hi) / 2 });
      }
    },
  );
  const { at: offset, shoulders }: { at: number[]; shoulders: number } =
    humanConicSectionOffsets(target);
  const out: number[] = new Array<number>(humanConicSectionUnits(target).length).fill(
    0,
  );
  // Points of the target anchors, and each anchor's values.
  const points: AutoMovieVector2Tuple[] = placed.map(
    (q: { arc: number; t: number }): AutoMovieVector2Tuple =>
      at(q.arc, q.t).point,
  );
  let previous: number = 0;
  target.anchors.forEach(
    (anchor: IAutoMovieHumanConicSection.IAnchor, k: number): void => {
      const o: number = offset[k]!;
      if (anchor.kind === "u" || anchor.kind === "v") {
        out[o] = points[k]![0];
        if (anchor.mid !== true) out[o + 1] = points[k]![1];
        return;
      }
      if (anchor.kind === "m") {
        // A median the conversion keeps: its share on its neighbours' triangle, read as `resolve` places it.
        const [before, after]: [number, number] = [k - 1, k + 1];
        const p0: AutoMovieVector2Tuple = points[before]!,
          p2: AutoMovieVector2Tuple = points[after]!;
        const corner: AutoMovieVector2Tuple = humanConicSectionMeet(
          p0,
          [
            Math.cos(at(placed[before]!.arc, placed[before]!.t).heading),
            Math.sin(at(placed[before]!.arc, placed[before]!.t).heading),
          ],
          p2,
          [
            Math.cos(at(placed[after]!.arc, placed[after]!.t).heading),
            Math.sin(at(placed[after]!.arc, placed[after]!.t).heading),
          ],
        );
        const middle: AutoMovieVector2Tuple = [
          (p0[0] + p2[0]) / 2,
          (p0[1] + p2[1]) / 2,
        ];
        const span: number =
          Math.hypot(corner[0] - middle[0], corner[1] - middle[1]) || 1;
        out[o] =
          ((points[k]![0] - middle[0]) * (corner[0] - middle[0]) +
            (points[k]![1] - middle[1]) * (corner[1] - middle[1])) /
          span ** 2;
        return;
      }
      if (anchor.kind !== "f")
        throw new Error(
          `convert: anchor kind ${anchor.kind} is not converted`,
        );
      if (k === 0 || target.anchors[k - 1]!.kind !== "f") previous = 0;
      const [before, after]: [number, number] = humanConicSectionFrame(k, target);
      const read: IConvertRead = humanConicSectionUnplace(
        points[before]!,
        points[after]!,
        points[k]!,
        at(placed[k]!.arc, placed[k]!.t).heading,
        previous,
      );
      out[o] = read.values[0];
      out[o + 1] = read.values[1];
      out[o + 2] = read.values[2];
      previous = read.t;
    },
  );
  // Each target arc is the piece of its base arc between its two ends' parameters.
  const pieces: number = target.mirror
    ? target.anchors.length - 1
    : target.anchors.length;
  for (let j: number = 0; j < pieces; ++j) {
    const a: { arc: number; t: number } = placed[j]!;
    const b: { arc: number; t: number } = placed[(j + 1) % placed.length]!;
    const k: number = a.arc;
    const tb: number = b.arc === k ? b.t : 1;
    const W0: number = blossom(k, a.t, a.t).weight,
      W1: number = blossom(k, a.t, tb).weight,
      W2: number = blossom(k, tb, tb).weight;
    const w: number = W1 / Math.sqrt(W0 * W2);
    out[shoulders + j] = w / (1 + w);
  }
  return out;
}

interface IConvertControlsResult {
  p: [AutoMovieVector2Tuple, AutoMovieVector2Tuple, AutoMovieVector2Tuple];
  w: number;
}

interface IConvertBlossomResult {
  x: AutoMovieVector2Tuple;
  weight: number;
}

interface IConvertAtResult {
  point: AutoMovieVector2Tuple;
  heading: number;
}

interface IConvertPlacedItem {
  arc: number;
  t: number;
}

interface IConvertRead {
  values: [number, number, number];
  t: number;
}
