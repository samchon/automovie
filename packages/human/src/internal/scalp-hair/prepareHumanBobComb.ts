import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector as Vector,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import type { IHumanBobRoot } from "./IHumanBobRoot";
import { clearHumanHairStep } from "./clearHumanHairStep";
import { measureHumanBobHair } from "./measureHumanBobHair";
import { readHumanBobRoot } from "./readHumanBobRoot";

/**
 * Prepare the comb of a bob parted at the midline and cut at one level.
 *
 * Ported from `generate_length_locked_combed_guides` in CharBaby's
 * src/charbaby/hair/length_matrix_comb.py at 047e164d (MIT, Copyright (c) 2026
 * charbaby contributors). Hair at the front is full length: it sweeps sideways
 * over an arch that follows the front hairline, never under it, and falls only
 * once it has left the face, so nothing hangs over the eyes. Each layer lies
 * over the one below, the tips turn in, and four passes fair the guide at fixed
 * step lengths.
 *
 * The source takes an observed hair shell, an ear mask and random jitters as
 * options. Without a shell it uses the constant hem, outer radius and ceiling
 * taken here. The generated skin, ears included, stands for its collision
 * trees, so no mask is needed. A level cut then trims each guide at the hem, as
 * the contract of the bob asks, instead of ending it at its estimated length.
 *
 * @param cranium Head the guides stay outside.
 * @param roots Every root of the cut on the skin, figure metres.
 * @param hem Height of the level cut in the figure, metres.
 * @returns A comb from a root, its unit outward normal and a step count over
 *   its estimated length to points from root to hem, three numbers each, or to
 *   null when the guide never reaches the hem.
 */
export function prepareHumanBobComb(
  cranium: IHumanHairCranium,
  roots: readonly AutoMovieVector3Tuple[],
  hem: number,
): {
  readonly length: (position: AutoMovieVector3Tuple) => number;
  readonly comb: (
    position: AutoMovieVector3Tuple,
    normal: AutoMovieVector3Tuple,
    steps: number,
  ) => number[] | null;
} {
  const low: number[] = [0, 1, 2].map((axis: number): number =>
    roots.reduce((least: number, root: AutoMovieVector3Tuple): number => Math.min(least, root[axis]!), Infinity));
  const high: number[] = [0, 1, 2].map((axis: number): number =>
    roots.reduce((most: number, root: AutoMovieVector3Tuple): number => Math.max(most, root[axis]!), -Infinity));
  const centre: AutoMovieVector3Tuple = [
    (low[0]! + high[0]!) / 2,
    low[1]! + 0.38 * (high[1]! - low[1]!),
    (low[2]! + high[2]!) / 2,
  ];
  function read(position: AutoMovieVector3Tuple): IHumanBobRoot {
    const [x, y, z]: AutoMovieVector3Tuple = Vector.sub(position, centre);
    return readHumanBobRoot([-z, -x, y]);
  }
  const scalp: IHumanBobRoot[] = roots.map(read);
  const skull: number = percentile(
    scalp.map((root: IHumanBobRoot): number => Math.hypot(...root.offset)),
    0.5,
  );
  const front: number[] = scalp
    .filter((root: IHumanBobRoot): boolean => Math.abs(root.bearing) < 48 && root.offset[2] > 0)
    .map((root: IHumanBobRoot): number => root.offset[2]);
  const arch: number = front.length === 0 ? 0.045 : percentile(front, 0.12);
  // Scale crown loft and outer silhouette directly to the wearer's cranium
  // instead of fixed large-head constants so temples drape sleekly without
  // ballooning outward.
  const space: number = Math.min(0.018, 0.16 * cranium.height);
  const ceiling: number = high[1]! - centre[1] + space;
  const loft: number = Math.min(0.018, Math.max(0.01, space));
  const drop: number = hem - centre[1];
  function length(root: IHumanBobRoot): number {
    return measureHumanBobHair(
      root,
      drop,
      skull,
      Math.min(0.024, Math.max(0.012, space)),
    );
  }
  /**
   * Keep the end of one fixed step in the comb's frame clear of the head.
   *
   * @param least Clearance below which the end moves out to the gap.
   */
  function clear(
    from: AutoMovieVector3Tuple,
    to: AutoMovieVector3Tuple,
    step: number,
    gap: number,
    least: number = gap,
    root?: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    const [x, y, z]: AutoMovieVector3Tuple = Vector.sub(
      clearHumanHairStep(cranium, figure(from), figure(to), step, gap, least, root),
      centre,
    );
    return [-z, -x, y];
  }
  function figure(point: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return [centre[0] - point[1], centre[1] + point[2], centre[2] - point[0]];
  }

  return {
    length: (position: AutoMovieVector3Tuple): number => length(read(position)),
    comb(
      position: AutoMovieVector3Tuple,
      normal: AutoMovieVector3Tuple,
      steps: number,
    ): number[] | null {
      const root: IHumanBobRoot = read(position);
      const { layer, side, exit }: IHumanBobRoot = root;
      const step: number = length(root) / steps;
      const out: AutoMovieVector3Tuple = [-normal[2], -normal[0], normal[1]];
      const guide: AutoMovieVector3Tuple[] = [root.offset];
      let last: AutoMovieVector3Tuple = root.offset;
      const turn: number = wrap(exit - root.bearing);
      const begin: number = Math.abs(root.bearing) < 95
        ? Math.min(1, Math.abs(turn) / 25)
        : 0;
      const start: number = Math.max(1e-4, Math.hypot(last[0], last[1]));
      // Midline roots arch slightly inward/upward over the part at k = 0..1
      // before sweeping smoothly to their own side, closing the bare zigzag
      // parting without shifting roots beyond 14 mm of the midline.
      const nearPart: number = 1 - clamp(Math.abs(root.offset[0]) / 0.014);
      const partEase: number = 0.2 + 0.8 * (1 - nearPart);
      let heading: AutoMovieVector3Tuple = Vector.unit(Vector.combine([
        [0.62 + 0.22 * nearPart, out],
        [0.45 * partEase * begin * Math.sign(turn), [-last[1] / start, last[0] / start, 0]],
        [-0.28 * nearPart * side, [1, 0, 0]],
        [0.22 * (1 - begin), DOWN],
      ])) ?? out;
      // From the vertex a guide crosses at most half the head's outline before
      // it falls the whole drop. Two more steps outlast the fairing.
      const limit: number = Math.ceil(
        (length(root) + Math.PI * Math.max(cranium.breadth, cranium.depth, cranium.height)) / step,
      ) + 2;
      for (let k: number = 1; k <= limit && last[2] > drop - 2 * step; ++k) {
        const share: number = Math.min(1, k / steps);
        const radius: number = Math.max(1e-4, Math.hypot(last[0], last[1]));
        const bearing: number = Math.atan2(last[0], -last[1]) / DEGREE;
        const away: number = Math.abs(bearing);
        const left: number = wrap(exit - bearing);
        const face: number = clamp((76 - away) / 28);
        const sweep: number = Math.min(1, Math.abs(left) / 22) *
          (2.25 * face + 1.0 * (1 - face));
        // Smooth parabolic temple dome avoids a flat horizontal shelf / 90 deg
        // temple corner while keeping the midline well above the eyes.
        const archDrop: number = clamp(away / 68);
        const floor: number = arch - 0.026 * archDrop * archDrop;
        const lift: number = (0.05 * bell((share - 0.12) / 0.18) +
          1.8 * clamp((floor - last[2]) / 0.018) -
          2.2 * clamp((last[2] - (ceiling - 0.004)) / 0.015)) * face;
        const cleared: number = clamp((away - 42) / 36);
        // Second-order cranial falloff with temple/nape gravity release
        // (SamG-Coder/HumanGenProc@63a1591eea, crates/body-render/src/pages/head_hair.rs:479-500, MIT):
        // hug the crown while releasing free ends smoothly toward vertical gravity past the temples.
        const release: number = cleared * clamp((share - 0.12) / 0.5);
        const fall: number = away > 95
          ? 0.92 + 0.95 * share
          : (0.08 + 0.28 * (1 - face)) * (1 - cleared) +
            (0.72 + 1.2 * AutoMovieGeometryMath.pow(share, 0.75) + 0.45 * release) * cleared;
        const outerRadius: number = cranium.breadth + 0.006 + 0.012 * layer;
        const pull: number = Math.min(0.4, Math.max(-0.75,
          (outerRadius - radius) / 0.04)) * cleared * (1 - 0.91 * release) *
          Math.sin(Math.PI * Math.min(0.92, Math.max(0.05, share)));
        const hugRadius: number = cranium.breadth + 0.004 + 0.38 * layer * loft;
        const hug: number = 1.45 * face *
          clamp((radius - hugRadius) / 0.018);
        const bevel: number = 0.24 * cleared *
          AutoMovieGeometryMath.pow(clamp((share - 0.7) / 0.3), 1.4);
        const flow: AutoMovieVector3Tuple = Vector.unit(Vector.combine([
          [(0.2 + 0.2 * layer) * bell(share / 0.1) * (1 - 0.55 * face), out],
          [sweep * Math.sign(left), [-last[1] / radius, last[0] / radius, 0]],
          [fall - lift, DOWN],
          [pull - hug - bevel, [last[0] / radius, last[1] / radius, 0]],
        ])) ?? heading;
        heading = Vector.unit(
          Vector.combine([[0.68, flow], [0.32, heading]]),
        ) ?? flow;
        let next: AutoMovieVector3Tuple = Vector.combine([[1, last], [step, heading]]);
        // Over the face no hair passes below the arch.
        if (Math.abs(Math.atan2(next[0], -next[1])) / DEGREE < 68 && next[2] < floor)
          next = reach(last, [next[0] + 0.45 * side * step, next[1], floor], step);
        const gap: number = 0.0035 + 0.48 * layer * loft * (1 - 0.55 * share) +
          (next[1] < -0.048 && Math.abs(next[0]) < 0.062 && next[2] < 0.042 ? 0.006 : 0);
        // A step can enter the root's own facet immediately and come back
        // out through its neighbour. Require departure into the exterior.
        next = clear(last, next, step, gap, gap, k === 1 ? normal : undefined);
        heading = Vector.unit(Vector.sub(next, last)) ?? heading;
        guide.push(next);
        last = next;
      }
      for (let pass: number = 0; pass < PASSES; ++pass) {
        const faired: AutoMovieVector3Tuple[] = guide.map((
          point: AutoMovieVector3Tuple,
          k: number,
        ): AutoMovieVector3Tuple =>
          k === 0 || k === guide.length - 1
            ? point
            : Vector.combine([[0.22, guide[k - 1]!], [0.56, point], [0.22, guide[k + 1]!]]));
        for (let k: number = 1; k < guide.length; ++k)
          guide[k] = clear(
            guide[k - 1]!,
            reach(guide[k - 1]!, faired[k]!, step),
            step,
            0.0032,
            0.0028,
            k === 1 ? normal : undefined,
          );
      }
      const points: number[] = [...position];
      for (let k: number = 1; k <= limit; ++k) {
        const from: AutoMovieVector3Tuple = guide[k - 1]!;
        // Fairing around the ear can spend the entire two-step allowance.
        // Continue the falling tangent within the same step budget and
        // clear each added chord before cutting it at the hem.
        if (k === guide.length) {
          const direction: AutoMovieVector3Tuple =
            Vector.unit(Vector.sub(from, guide[k - 2]!)) ?? DOWN;
          const end: AutoMovieVector3Tuple = Vector.combine([
            [1, from], [step, direction[2] < 0 ? direction : DOWN],
          ]);
          guide.push(clear(from, end, step, 0.0032, 0.0028));
        }
        const to: AutoMovieVector3Tuple = guide[k]!;
        if (to[2] > drop) {
          points.push(...figure(to));
          continue;
        }
        points.push(...figure(Vector.combine([
          [1, from], [(from[2] - drop) / (from[2] - to[2]), Vector.sub(to, from)],
        ])));
        return points;
      }
      return null;
    },
  };
}

const DEGREE: number = Math.PI / 180;

const DOWN: AutoMovieVector3Tuple = [0, 0, -1];

/** Fairing passes of the source. */
const PASSES: number = 4;

/** End of one step of fixed length toward a point. */
function reach(
  from: AutoMovieVector3Tuple,
  to: AutoMovieVector3Tuple,
  step: number,
): AutoMovieVector3Tuple {
  const along: AutoMovieVector3Tuple | null = Vector.unit(Vector.sub(to, from));
  if (along === null) throw new Error("A combed guide repeats a point.");
  return Vector.combine([[1, from], [step, along]]);
}

function bell(value: number): number {
  return Math.exp(-value * value);
}

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Wrap a difference of bearings into the half turn either way. */
function wrap(value: number): number {
  return value - 360 * Math.round(value / 360);
}

/** Linearly interpolated order statistic, as NumPy's default. */
function percentile(values: readonly number[], share: number): number {
  const sorted: number[] = [...values].sort((a: number, b: number): number => a - b);
  const at: number = share * (sorted.length - 1);
  const low: number = sorted[Math.floor(at)]!;
  return low + (at - Math.floor(at)) * (sorted[Math.ceil(at)]! - low);
}
