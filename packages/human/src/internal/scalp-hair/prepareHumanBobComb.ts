import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import type { IHumanBobRoot } from "./IHumanBobRoot";
import { clearHumanHairStep } from "./clearHumanHairStep";
import { measureHumanBobHair } from "./measureHumanBobHair";
import { prepareHumanHairOutline } from "./prepareHumanHairOutline";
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
 * The source lifts hair to its full loft at the first step, which parts the
 * crown in a furrow. Here the clearance grows from the root. A guide also stays
 * on the same share of the outline of `prepareHumanHairOutline` as its root, so
 * hair hangs over the ear as one curtain.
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
  let low0: number = Infinity;
  let low1: number = Infinity;
  let low2: number = Infinity;
  let high0: number = -Infinity;
  let high1: number = -Infinity;
  let high2: number = -Infinity;
  for (let i: number = 0; i < roots.length; ++i) {
    const r: AutoMovieVector3Tuple = roots[i]!;
    if (r[0] < low0) low0 = r[0];
    if (r[1] < low1) low1 = r[1];
    if (r[2] < low2) low2 = r[2];
    if (r[0] > high0) high0 = r[0];
    if (r[1] > high1) high1 = r[1];
    if (r[2] > high2) high2 = r[2];
  }
  const cx: number = (low0 + high0) / 2;
  const cy: number = low1 + 0.38 * (high1 - low1);
  const cz: number = (low2 + high2) / 2;
  function read(position: AutoMovieVector3Tuple): IHumanBobRoot {
    const x: number = position[0] - cx;
    const y: number = position[1] - cy;
    const z: number = position[2] - cz;
    return readHumanBobRoot([-z, -x, y]);
  }
  const scalp: IHumanBobRoot[] = new Array<IHumanBobRoot>(roots.length);
  const radii: number[] = new Array<number>(roots.length);
  const front: number[] = [];
  for (let i: number = 0; i < roots.length; ++i) {
    const item: IHumanBobRoot = read(roots[i]!);
    scalp[i] = item;
    radii[i] = Math.hypot(item.offset[0], item.offset[1], item.offset[2]);
    if (Math.abs(item.bearing) < 48 && item.offset[2] > 0)
      front.push(item.offset[2]);
  }
  const skull: number = percentile(radii, 0.5);
  const arch: number = front.length === 0 ? 0.045 : percentile(front, 0.12);
  // Scale crown loft and outer silhouette directly to the wearer's cranium
  // instead of fixed large-head constants so temples drape sleekly without
  // ballooning outward.
  const space: number = Math.min(0.018, 0.16 * cranium.height);
  const ceiling: number = high1 - cy + space;
  const loft: number = Math.min(0.018, Math.max(0.01, space));
  const drop: number = hem - cy;
  const measureSpace: number = Math.min(0.024, Math.max(0.012, space));
  const piMaxCranium: number = Math.PI * Math.max(cranium.breadth, cranium.depth, cranium.height);
  function length(root: IHumanBobRoot): number {
    return measureHumanBobHair(root, drop, skull, measureSpace);
  }
  const outline: (direction: AutoMovieVector3Tuple) => number =
    prepareHumanHairOutline(cranium, roots, hem);

  /** Share of the outline's distance at which a root lies, 1 at most. */
  function place(position: AutoMovieVector3Tuple): number {
    const x: number = position[0] - cranium.centre[0];
    const y: number = position[1] - cranium.centre[1];
    const z: number = position[2] - cranium.centre[2];
    const away: number = Math.hypot(x, y, z);
    return Math.min(1, away / outline([x / away, y / away, z / away]));
  }

  /**
   * Keep the end of one fixed step in the comb's frame clear of the head.
   *
   * @param inside Share of the outline that the end stays outside.
   * @param least Clearance below which the end moves out to the gap.
   */
  function clear(
    from: AutoMovieVector3Tuple,
    to: AutoMovieVector3Tuple,
    step: number,
    inside: number,
    gap: number,
    least: number = gap,
    root?: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    const cleared: AutoMovieVector3Tuple = clearHumanHairStep(
      {
        centre: cranium.centre,
        obstruct: cranium.obstruct,
        radius(direction: AutoMovieVector3Tuple): number | null {
          const skin: number | null = cranium.radius(direction);
          const hung: number = inside * outline(direction);
          // The outline is open below, where only the skin holds hair out.
          return hung === Infinity ? skin : Math.max(skin ?? 0, hung);
        },
      },
      [cx - from[1], cy + from[2], cz - from[0]],
      [cx - to[1], cy + to[2], cz - to[0]],
      step,
      gap,
      least,
      root,
    );
    return [-(cleared[2] - cz), -(cleared[0] - cx), cleared[1] - cy];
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
      const rootLen: number = length(root);
      const step: number = rootLen / steps;
      const own: number = place(position);
      /** Share of the outline at a step. The bevel turns the tips in under it. */
      function hold(k: number): number {
        return own * (1 - 0.05 * clamp((k / steps - 0.7) / 0.3));
      }
      /** Growth of the clearance along the hair, 0 at the root. */
      function rise(k: number): number {
        const x: number = clamp(k * step / LOFTED);
        return x * x * (3 - 2 * x);
      }
      const outX: number = -normal[2];
      const outY: number = -normal[0];
      const outZ: number = normal[1];
      const guide: AutoMovieVector3Tuple[] = [root.offset];
      let last: AutoMovieVector3Tuple = root.offset;
      const turn: number = wrap(exit - root.bearing);
      const begin: number = Math.abs(root.bearing) < 95
        ? Math.min(1, Math.abs(turn) / 25)
        : 0;
      const start: number = Math.max(1e-4, Math.hypot(last[0], last[1]));
      const beginTurn: number = 0.55 * begin * Math.sign(turn) / start;
      let hx: number = 0.2 * outX - beginTurn * last[1];
      let hy: number = 0.2 * outY + beginTurn * last[0];
      let hz: number = 0.2 * outZ - 0.25 * (1 - begin);
      const hInitLen: number = Math.hypot(hx, hy, hz);
      if (hInitLen > 0) {
        hx /= hInitLen;
        hy /= hInitLen;
        hz /= hInitLen;
      } else {
        hx = outX;
        hy = outY;
        hz = outZ;
      }
      // From the vertex a guide crosses at most half the head's outline before
      // it falls the whole drop. Two more steps outlast the fairing.
      const limit: number = Math.ceil((rootLen + piMaxCranium) / step) + 2;
      const outerRadius: number = cranium.breadth + 0.006 + 0.012 * layer;
      const hugRadius: number = cranium.breadth + 0.004 + 0.38 * layer * loft;
      const layerOutScale: number = 0.2 + 0.2 * layer;
      const layerLoft: number = 0.48 * layer * loft;
      for (let k: number = 1; k <= limit && last[2] > drop - 2 * step; ++k) {
        const share: number = Math.min(1, k / steps);
        const lx: number = last[0];
        const ly: number = last[1];
        const lz: number = last[2];
        const radius: number = Math.max(1e-4, Math.hypot(lx, ly));
        const bearing: number = Math.atan2(lx, -ly) / DEGREE;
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
          1.8 * clamp((floor - lz) / 0.018) -
          2.2 * clamp((lz - (ceiling - 0.004)) / 0.015)) * face;
        const cleared: number = clamp((away - 42) / 36);
        // Second-order cranial falloff with temple/nape gravity release
        // (SamG-Coder/HumanGenProc@63a1591eea, crates/body-render/src/pages/head_hair.rs:479-500, MIT):
        // hug the crown while releasing free ends smoothly toward vertical gravity past the temples.
        const release: number = cleared * clamp((share - 0.12) / 0.5);
        const fall: number = away > 95
          ? 0.92 + 0.95 * share
          : (0.08 + 0.28 * (1 - face)) * (1 - cleared) +
            (0.72 + 1.2 * AutoMovieGeometryMath.pow(share, 0.75) + 0.45 * release) * cleared;
        const pull: number = Math.min(0.4, Math.max(-0.75,
          (outerRadius - radius) / 0.04)) * cleared * (1 - 0.91 * release) *
          Math.sin(Math.PI * Math.min(0.92, Math.max(0.05, share)));
        const hug: number = 1.45 * face * clamp((radius - hugRadius) / 0.018);
        const bevel: number = 0.24 * cleared *
          AutoMovieGeometryMath.pow(clamp((share - 0.7) / 0.3), 1.4);
        const outW: number = layerOutScale * bell(share / 0.1) * (1 - 0.55 * face);
        const swW: number = (sweep * Math.sign(left)) / radius;
        const radW: number = (pull - hug - bevel) / radius;
        const fx: number = outW * outX - swW * ly + radW * lx;
        const fy: number = outW * outY + swW * lx + radW * ly;
        const fz: number = outW * outZ - (fall - lift);
        const fLen: number = Math.hypot(fx, fy, fz);
        const ufx: number = fLen > 0 ? fx / fLen : hx;
        const ufy: number = fLen > 0 ? fy / fLen : hy;
        const ufz: number = fLen > 0 ? fz / fLen : hz;
        const nhx: number = 0.68 * ufx + 0.32 * hx;
        const nhy: number = 0.68 * ufy + 0.32 * hy;
        const nhz: number = 0.68 * ufz + 0.32 * hz;
        const nhLen: number = Math.hypot(nhx, nhy, nhz);
        if (nhLen > 0) {
          hx = nhx / nhLen;
          hy = nhy / nhLen;
          hz = nhz / nhLen;
        } else {
          hx = ufx;
          hy = ufy;
          hz = ufz;
        }
        let nx: number = lx + step * hx;
        let ny: number = ly + step * hy;
        let nz: number = lz + step * hz;
        // Over the face no hair passes below the arch.
        if (Math.abs(Math.atan2(nx, -ny)) / DEGREE < 68 && nz < floor) {
          const rdx: number = nx + 0.45 * side * step - lx;
          const rdy: number = ny - ly;
          const rdz: number = floor - lz;
          const rdLen: number = Math.hypot(rdx, rdy, rdz);
          if (rdLen === 0) throw new Error("A combed guide repeats a point.");
          const invRd: number = step / rdLen;
          nx = lx + invRd * rdx;
          ny = ly + invRd * rdy;
          nz = lz + invRd * rdz;
        }
        const gap: number = ROOTED + rise(k) * (0.0035 - ROOTED +
          layerLoft * (1 - 0.55 * share) +
          (ny < -0.048 && Math.abs(nx) < 0.062 && nz < 0.042 ? 0.006 : 0));
        // A step can enter the root's own facet immediately and come back
        // out through its neighbour. Require departure into the exterior.
        const next: AutoMovieVector3Tuple = clear(
          last,
          [nx, ny, nz],
          step,
          hold(k),
          gap,
          gap,
          k === 1 ? normal : undefined,
        );
        const ddx: number = next[0] - lx;
        const ddy: number = next[1] - ly;
        const ddz: number = next[2] - lz;
        const ddLen: number = Math.hypot(ddx, ddy, ddz);
        if (ddLen > 0) {
          hx = ddx / ddLen;
          hy = ddy / ddLen;
          hz = ddz / ddLen;
        }
        guide.push(next);
        last = next;
      }
      const guideLen: number = guide.length;
      const fairedX: Float64Array = new Float64Array(guideLen);
      const fairedY: Float64Array = new Float64Array(guideLen);
      const fairedZ: Float64Array = new Float64Array(guideLen);
      for (let pass: number = 0; pass < PASSES; ++pass) {
        fairedX[0] = guide[0]![0];
        fairedY[0] = guide[0]![1];
        fairedZ[0] = guide[0]![2];
        for (let k: number = 1; k < guideLen - 1; ++k) {
          const prev: AutoMovieVector3Tuple = guide[k - 1]!;
          const curr: AutoMovieVector3Tuple = guide[k]!;
          const succ: AutoMovieVector3Tuple = guide[k + 1]!;
          fairedX[k] = 0.22 * prev[0] + 0.56 * curr[0] + 0.22 * succ[0];
          fairedY[k] = 0.22 * prev[1] + 0.56 * curr[1] + 0.22 * succ[1];
          fairedZ[k] = 0.22 * prev[2] + 0.56 * curr[2] + 0.22 * succ[2];
        }
        const tail: AutoMovieVector3Tuple = guide[guideLen - 1]!;
        fairedX[guideLen - 1] = tail[0];
        fairedY[guideLen - 1] = tail[1];
        fairedZ[guideLen - 1] = tail[2];
        for (let k: number = 1; k < guideLen; ++k) {
          const prev: AutoMovieVector3Tuple = guide[k - 1]!;
          const rdx: number = fairedX[k]! - prev[0];
          const rdy: number = fairedY[k]! - prev[1];
          const rdz: number = fairedZ[k]! - prev[2];
          const rdLen: number = Math.hypot(rdx, rdy, rdz);
          if (rdLen === 0) throw new Error("A combed guide repeats a point.");
          const invRd: number = step / rdLen;
          guide[k] = clear(
            prev,
            [prev[0] + invRd * rdx, prev[1] + invRd * rdy, prev[2] + invRd * rdz],
            step,
            hold(k),
            ROOTED + rise(k) * (0.0032 - ROOTED),
            0.875 * ROOTED + rise(k) * (0.0028 - 0.875 * ROOTED),
            k === 1 ? normal : undefined,
          );
        }
      }
      const points: number[] = [position[0], position[1], position[2]];
      for (let k: number = 1; k <= limit; ++k) {
        const from: AutoMovieVector3Tuple = guide[k - 1]!;
        // Fairing around the ear can spend the entire two-step allowance.
        // Continue the falling tangent within the same step budget and
        // clear each added chord before cutting it at the hem.
        if (k === guide.length) {
          const before: AutoMovieVector3Tuple = guide[k - 2]!;
          const dx: number = from[0] - before[0];
          const dy: number = from[1] - before[1];
          const dz: number = from[2] - before[2];
          const dLen: number = Math.hypot(dx, dy, dz);
          const end: AutoMovieVector3Tuple = dLen > 0 && dz < 0
            ? [from[0] + (step / dLen) * dx, from[1] + (step / dLen) * dy, from[2] + (step / dLen) * dz]
            : [from[0], from[1], from[2] - step];
          guide.push(clear(from, end, step, hold(k), 0.0032, 0.0028));
        }
        const to: AutoMovieVector3Tuple = guide[k]!;
        if (to[2] > drop) {
          points.push(cx - to[1], cy + to[2], cz - to[0]);
          continue;
        }
        const frac: number = (from[2] - drop) / (from[2] - to[2]);
        const ix: number = from[0] + frac * (to[0] - from[0]);
        const iy: number = from[1] + frac * (to[1] - from[1]);
        const iz: number = from[2] + frac * (to[2] - from[2]);
        points.push(cx - iy, cy + iz, cz - ix);
        return points;
      }
      return null;
    },
  };
}

const DEGREE: number = Math.PI / 180;

/** Fairing passes of the source. */
const PASSES: number = 4;

/** ESTIMATE: clearance at the first point of a guide, metres. */
const ROOTED: number = 0.0012;

/** ESTIMATE: arc over which the clearance reaches its full loft, metres. */
const LOFTED: number = 0.045;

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
