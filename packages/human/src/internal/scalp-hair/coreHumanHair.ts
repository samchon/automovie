import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations as U,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieMesh,
} from "@automovie/interface";

import { HUMAN_HAIR_BRIGHTEST } from "../hair-material/HUMAN_HAIR_BRIGHTEST";
import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import { HUMAN_HAIR_SOURCE_HEIGHT as HEAD_RADIUS } from "./HUMAN_HAIR_SOURCE_HEIGHT";
import type { IHumanHairCover } from "./IHumanHairCover";
import type { IHumanHairMass } from "./IHumanHairMass";
import type { IHumanHairShade } from "./IHumanHairShade";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import { chartHumanHairCore } from "./chartHumanHairCore";
import { dyeHumanHair } from "./dyeHumanHair";
import { faceHumanHair } from "./faceHumanHair";
import { netHumanHairCore } from "./netHumanHairCore";
import { streakHumanHair } from "./streakHumanHair";
import { toneHumanHair } from "./toneHumanHair";

/**
 * Close the inside of a cut with one opaque surface under its strips.
 *
 * Strips are blended, so scalp and background would show wherever few of them lie. The
 * hairs leave their length in a grid, more where the head behind them must not show: at
 * the back, the crown, the ears and before the shoulders. Its surface of equal density is
 * the core. Made from the hairs and not from the head, it keeps a part open and follows
 * long hair down. Tied and loose hair each have a density that is usual for them, and the
 * thinner of the two decides, or a dense tail would open holes in the loose hair beside it.
 * It is drawn in under the outermost hairs, for a field of density closes outside the hairs
 * that make it. Its light and its colour are those of the strips, or it would show as a
 * darker patch between them. Its pictures hold the streaks and the direction
 * of the hairs and mask it out toward the hem and at the roots, where only strips and
 * strokes show: a closed surface that meets the scalp would draw a hard edge along the
 * hairline and the part.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the opaque volume of its
 *   game mesh, its mask and the fit of its crown to the local outer radius. That one is
 *   thinned to 1,100 vertices and its strips are lifted over it. Here the full net stays
 *   and gives way by the same distance, under the strips of its portrait
 *
 * @param strands Hair of the cut.
 * @param hairs Hairs of a mass that is closed inside.
 * @param open Share of the sky's light at a place in the hair.
 * @param centre Middle of the head, figure metres.
 * @param blend Colours of the hairs, null where they are all alike.
 * @returns The surface, its pictures and how far hairs leave it, or null where the hair closes nowhere.
 */
export function coreHumanHair(
  strands: IHumanHairStrands,
  hairs: readonly number[],
  open: IHumanHairShade["open"],
  centre: AutoMovieVector3Tuple,
  blend: IHumanHairBlend | null,
  skullFloor?: (x: number, y: number, z: number) => number,
): (NonNullable<IHumanHairCover["core"]> & IHumanHairMass) | null {
  if (hairs.length === 0) return null;
  const { points, positions: way, keys, locks }: IHumanHairStrands = strands;
  const low: number[] = [Infinity, Infinity, Infinity];
  const high: number[] = [-Infinity, -Infinity, -Infinity];
  for (const hair of hairs)
    for (let at: number = 3 *
      points *
      hair; at < 3 * points * (hair +
      1); ++at) {
      low[at % 3] = Math.min(low[at % 3]!, way[at]!);
      high[at % 3] = Math.max(high[at % 3]!, way[at]!);
    }
  const cell: number = Math.max(
    0.0035,
    Math.max(...low.map((from: number, k: number): number => high[k]! - from)) / 96,
  );
  const [w, h, d]: number[] = low.map(
    (from: number, k: number): number => Math.ceil((high[k]! - from) / cell) + 9,
  );
  const origin: number[] = low.map((from: number): number => from - 4 * cell);
  const size: number = w! * h! * d!;
  const loose: number = hairs.filter(
    (hair: number): boolean => locks?.tied[hair] !== 1,
  ).length;
  const mixed: boolean = loose > 0 && loose < hairs.length;
  // Density, then the colour of the hair that makes it, its way to its tip and that from its
  // root, and where a cut is tied in part the density of its loose hair.
  const fields: Float32Array[] = Array.from(
    { length: mixed ? 7 : 6 },
    (): Float32Array => new Float32Array(size),
  );
  const invCell: number = 1 / cell;
  const ox0: number = origin[0]!;
  const oy0: number = origin[1]!;
  const oz0: number = origin[2]!;
  const wGrid: number = w!;
  const hGrid: number = h!;
  const dGrid: number = d!;
  const f0: Float32Array = fields[0]!;
  const f1: Float32Array = fields[1]!;
  const f2: Float32Array = fields[2]!;
  const f3: Float32Array = fields[3]!;
  const f4: Float32Array = fields[4]!;
  const f5: Float32Array = fields[5]!;
  const f6: Float32Array | undefined = fields[6];
  const arc: Float64Array = new Float64Array(points);
  let reach: number = 0;
  for (const hair of hairs) {
    for (let k: number = 1; k < points; ++k) {
      const at: number = 3 * (points * hair + k);
      arc[k] =
        arc[k -
        1]! + AutoMovieGeometryMath.hypot(way[at]! - way[at - 3]!, way[at + 1]! - way[at - 2]!, way[at + 2]! - way[at - 1]!);
    }
    const hairLen: number = arc[points - 1]!;
    reach += hairLen / hairs.length;
    const isLoose: boolean = mixed && locks!.tied[hair] !== 1;
    for (let k: number = 1; k < points; ++k) {
      const at: number = 3 * (points * hair + k);
      const px0: number = way[at - 3]!;
      const py0: number = way[at - 2]!;
      const pz0: number = way[at - 1]!;
      const sx: number = way[at]! - px0;
      const sy: number = way[at + 1]! - py0;
      const sz: number = way[at + 2]! - pz0;
      const parts: number = Math.max(
        1,
        Math.ceil(2 * AutoMovieGeometryMath.hypot(sx, sy, sz) * invCell),
      );
      const along: number = k / (points - 1);
      const weight: number = weigh(
        way[at]! - centre[0] + 0.01,
        way[at + 1]! - centre[1],
        along,
      );
      const tone: number = toneHumanHair(along);
      const dye: AutoMovieVector3Tuple = dyeHumanHair(
        keys[hair]!,
        blend,
        along,
      );
      const wTone0: number = weight * tone * dye[0];
      const wTone1: number = weight * tone * dye[1];
      const wTone2: number = weight * tone * dye[2];
      const arcPrev: number = arc[k - 1]!;
      const arcDelta: number = arc[k]! - arcPrev;
      for (let part: number = 0; part < parts; ++part) {
        const t: number = (part + 0.5) / parts;
        const x: number = Math.round((px0 + t * sx - ox0) * invCell);
        const y: number = Math.round((py0 + t * sy - oy0) * invCell);
        const z: number = Math.round((pz0 + t * sz - oz0) * invCell);
        const to: number = x + wGrid * (y + hGrid * z);
        f0[to]! += weight;
        f1[to]! += wTone0;
        f2[to]! += wTone1;
        f3[to]! += wTone2;
        const place: number = arcPrev + t * arcDelta;
        f4[to]! += weight * (hairLen - place);
        f5[to]! += weight * place;
        if (isLoose) f6![to]! += weight;
      }
    }
  }
  const hung: Float32Array = fields[0]!.slice();
  let spare: Float32Array = new Float32Array(size);
  for (const [i, field] of fields.entries()) {
    let from: Float32Array = field;
    for (const stride of [1, w!, w! * h!]) {
      spare.fill(0);
      for (let at: number = stride; at < size - stride; ++at)
        spare[at] =
          (from[at -
          stride]! +
          2 * from[at]! +
          from[at +
          stride]!) / 4;
      [from, spare] = [spare, from];
    }
    fields[i] = from;
  }
  const density: Float32Array = fields[0]!;
  // Short cuts deposit thinner density shells across curved parietal/crown transitions,
  // so ease the isosurface threshold proportionally to reach / headRadius for continuous crown coverage.
  const reachRatio: number = reach / HEAD_RADIUS;
  const shareThreshold: number = 0.88 -
    0.2 * (1 -
    U.smoothstepBetween(0.42, 0.77, reachRatio));
  const threshold: number = Math.max(0.08, shareThreshold * Math.min(
    ...(mixed ? [fields[6]!, density.map((value: number, at: number): number => value - fields[6]![at]!)] : [density]).map(usual),
  ));
  const mass: Float32Array = density.slice();
  // The lower curtain of long hair behind the head closes at its own density.
  for (let at: number = 0; at < size; ++at) {
    const up: number = origin[1]! + cell * (Math.floor(at / w!) %
      h!) -
      centre[1];
    const ahead: number = origin[0]! + cell * (at % w!) - centre[0] + 0.01;
    if (up < -0.06 && ahead < 0)
      density[at]! *=
        1 + 2.3 * Math.min(1, (-0.06 - up) / 0.12) * Math.min(1, -ahead / 0.065);
  }
  const net: ReturnType<typeof netHumanHairCore> = netHumanHairCore(
    density,
    [w!, h!, d!],
    threshold,
  );
  const count: number = net.cells.length;
  if (count === 0) return null;
  const positions: Float64Array = net.points.map(
    (value: number, i: number): number => origin[i % 3]! + cell * value,
  );
  const { indices }: typeof net = net;
  /** Share of their length that the hairs have run at each corner. */
  const runs: readonly number[] = net.cells.map(
    (at: number): number => fields[5]![at]! / (mass[at]! || 1) / reach,
  );
  const normals: Float64Array = smooth(positions, indices);
  sink();

  const colors: number[] = [];
  const uvs: number[] = [];
  const places: AutoMovieVector3Tuple[] = [];
  const lights: number[] = [];
  const plains: number[] = [];
  const tips: number[] = [];
  let floor: number = Infinity;
  for (const hair of hairs)
    for (let k: number = 0; k < points; ++k)
      floor = Math.min(floor, way[3 * (points * hair + k) + 1]! - centre[1]);
  const height: number = Math.max(0.2, Math.PI * 0.055 + 0.02 - floor);
  for (let i: number = 0; i < count; ++i) {
    const place: AutoMovieVector3Tuple = [
      positions[3 * i]! - centre[0],
      positions[3 * i + 1]! - centre[1],
      positions[3 * i + 2]! - centre[2],
    ];
    places.push(place);
    const face: AutoMovieVector3Tuple = faceHumanHair(...place);
    const facing: number = normals[3 *
      i]! * face[0] +
      normals[3 * i +
      1]! * face[1] +
      normals[3 * i +
      2]! * face[2];
    const outward: number = U.smoothstepBetween(-0.35, 0.25, facing);
    // The strips over it have more light than it has, and it would show between them as a dark patch.
    lights.push(
      open(
        positions[3 * i]! + GAP * face[0],
        positions[3 * i + 1]! + GAP * face[1],
        positions[3 * i + 2]! + GAP * face[2],
      ),
    );
    const at: number = net.cells[i]!;
    const full: number = mass[at]! || 1;
    tips.push(fields[4]![at]! / full);
    const light: number = 1.18 * 1.14 * (0.8 + 0.2 * outward) *
      (1 -
        0.1 * Math.min(1, net.peaks[i]! / (5 * threshold))) / HUMAN_HAIR_BRIGHTEST;
    for (let c: number = 0; c < 3; ++c)
      colors.push(Math.min(1, light * fields[1 + c]![at]! / full));
    const shrink: number = 0.003 *
      U.smoothstepBetween(0.01, 0.15, -place[1]) *
      outward;
    let norm: number = 0;
    for (let axis: number = 0; axis < 3; ++axis) {
      positions[3 * i + axis]! -= shrink * face[axis]!;
      normals[3 * i + axis]! += 0.91 * (face[axis]! - normals[3 * i + axis]!);
      const component: number = normals[3 * i + axis]!;
      norm += component * component;
    }
    for (let axis: number = 0; axis < 3; ++axis)
      normals[3 * i +
      axis]! /= Math.sqrt(norm) || 1;
    const [u, v]: readonly [number, number] = chartHumanHairCore(...place);
    uvs.push(u, v / height);
    plains.push(
      U.smoothstepBetween(0, POLE, v) * U.smoothstepBetween(0, 0.5, facing),
    );
  }

  const kept: number[] = [];
  // Only the corners at the seam behind the head are doubled, a whole turn further on.
  const twins: Map<number, number> = new Map();
  const sources: number[] = [];
  for (let at: number = 0; at < indices.length; at += 3) {
    const corners: number[] = [
      indices[at]!,
      indices[at + 1]!,
      indices[at + 2]!,
    ];
    const across: number[] = corners.map((i: number): number => uvs[2 * i]!);
    const seam: boolean = Math.max(...across) - Math.min(...across) > 0.5;
    corners.forEach((i: number, k: number): void => {
      if (!seam || across[k]! >= 0.5) return void kept.push(i);
      let twin: number | undefined = twins.get(i);
      if (twin === undefined) {
        twins.set(i, twin = count + sources.length);
        sources.push(i);
      }
      kept.push(twin);
    });
  }
  const grid: Map<number, number[]> = indexHem(places);
  const shown: number[] = places.map((_: unknown, i: number): number =>
    hem(places, grid, i, tips[i]!, reach) * U.smoothstepBetween(0, Math.min(ENTRY, reach / 4), reach * runs[i]!));
  const double = (values: readonly number[]): number[] => [
    ...values,
    ...sources.map((i: number): number => values[i]!),
  ];
  const charted: number[] = [
    ...uvs,
    ...sources.flatMap((i: number): number[] => [uvs[2 * i]! + 1, uvs[2 * i + 1]!]),
  ];
  const join = (values: ArrayLike<number>): number[] => [
    ...Array.from(values),
    ...sources.flatMap((i: number): number[] => [values[3 * i]!, values[3 * i + 1]!, values[3 * i + 2]!]),
  ];
  return {
    outside,
    mesh: compact({
      positions: join(positions),
      normals: join(normals),
      colors: join(colors),
      uvs: charted,
      indices: kept,
      skin: null,
    }),
    atlas: streakHumanHair(strands, hairs, centre, height, {
      uvs: charted,
      indices: kept,
      shown: double(shown),
      open: double(lights),
      plain: double(plains),
    }),
  };

  /**
   * Draw the surface in to the outer radius of the hairs around each corner, whose weights
   * favour the outermost. It goes in by two cells at most, which is as far as the grid
   * spreads a hair, and never out. Under that it leaves the strips a gap, or both would
   * lie at one depth and break through each other.
   *
   * On a face that looks outward it goes in square to itself. Where hair lies on a back or
   * falls into a part, the way out of the head runs along the hair, and its neighbours up and
   * down the slope would hold it over the strips. The inner face has the mass before it and
   * goes the way of the head.
   */
  function sink(): void {
    const wide: number = 3 * cell;
    const invWideSq: number = 1 / (wide * wide);
    const maxDistSq: number = DEEP * DEEP + wide * wide;
    const range: number = Math.max(3, Math.ceil(DEEP / cell));
    for (let i: number = 0; i < count; ++i) {
      const p3: number = 3 * i;
      const px: number = positions[p3]!;
      const py: number = positions[p3 + 1]!;
      const pz: number = positions[p3 + 2]!;
      const away: AutoMovieVector3Tuple = faceHumanHair(
        px - centre[0],
        py - centre[1],
        pz - centre[2],
      );
      const nx: number = normals[p3]!;
      const ny: number = normals[p3 + 1]!;
      const nz: number = normals[p3 + 2]!;
      const own: number = U.smoothstepBetween(
        0, 0.5, away[0] * nx + away[1] * ny + away[2] * nz,
      );
      const mx: number = away[0] + own * (nx - away[0]);
      const my: number = away[1] + own * (ny - away[1]);
      const mz: number = away[2] + own * (nz - away[2]);
      const invNorm: number = 1 / AutoMovieGeometryMath.hypot(mx, my, mz);
      const fx: number = mx * invNorm;
      const fy: number = my * invNorm;
      const fz: number = mz * invNorm;
      const cx: number = Math.round((px - ox0) * invCell);
      const cy: number = Math.round((py - oy0) * invCell);
      const cz: number = Math.round((pz - oz0) * invCell);
      const zMin: number = Math.max(0, cz - range);
      const zMax: number = Math.min(dGrid - 1, cz + range);
      const yMin: number = Math.max(0, cy - range);
      const yMax: number = Math.min(hGrid - 1, cy + range);
      const xMin: number = Math.max(0, cx - range);
      const xMax: number = Math.min(wGrid - 1, cx + range);
      let sum: number = 0;
      let norm: number = 0;
      for (let z: number = zMin; z <= zMax; ++z) {
        const oz: number = oz0 + cell * z - pz;
        const ozSq: number = oz * oz;
        const zOff: number = hGrid * z;
        for (let y: number = yMin; y <= yMax; ++y) {
          const oy: number = oy0 + cell * y - py;
          const oyzSq: number = oy * oy + ozSq;
          if (oyzSq > maxDistSq) continue;
          const yOff: number = wGrid * (y + zOff);
          for (let x: number = xMin; x <= xMax; ++x) {
            const hair: number = hung[x + yOff]!;
            if (hair === 0) continue;
            const ox: number = ox0 + cell * x - px;
            const distSq: number = ox * ox + oyzSq;
            if (distSq > maxDistSq) continue;
            const out: number = ox * fx + oy * fy + oz * fz;
            if (Math.abs(out) > DEEP) continue;
            const aside: number = (distSq - out * out) * invWideSq;
            if (aside >= 1) continue;
            const rem: number = 1 - aside;
            const weight: number = hair *
              AutoMovieGeometryMath.exp(out / OUTER) *
              rem *
              rem;
            sum += weight * out;
            norm += weight;
          }
        }
      }
      if (norm !== 0) {
        const step: number = Math.min(0, Math.max(-2 * cell, sum / norm)) -
          GAP * U.smoothstepBetween(0, 0.12, runs[i]!);
        positions[p3] = px + step * fx;
        positions[p3 + 1] = py + step * fy;
        positions[p3 + 2] = pz + step * fz;
      }
      // Keep the visible outer cranial core strictly above the skull shell so short hair
      // never sinks inside the scalp and exposes bald skin windows.
      if (skullFloor !== undefined && own > 0) {
        const rx: number = positions[p3]! - centre[0];
        const ry: number = positions[p3 + 1]! - centre[1];
        const rz: number = positions[p3 + 2]! - centre[2];
        if (ry / HEAD_RADIUS >= -0.35) {
          const curR: number = AutoMovieGeometryMath.hypot(rx, ry, rz);
          const minR: number = skullFloor(rx, ry, rz);
          if (curR > 1e-6 && curR < minR) {
            const lift: number = minR / curR;
            positions[p3] = centre[0] + rx * lift;
            positions[p3 + 1] = centre[1] + ry * lift;
            positions[p3 + 2] = centre[2] + rz * lift;
          }
        }
      }
    }
  }

  /**
   * Share of its way on which a hair runs outside the mass, by more than the breadth that a
   * strip gives to one hair. The last quarter, over which the mass thins out, does not count.
   */
  function outside(hair: number): number {
    const last: number = Math.floor(0.75 * (points - 1));
    let apart: number = 0;
    for (let k: number = 1; k <= last; ++k) {
      const at: number = 3 * (points * hair + k);
      const wx: number = way[at]!;
      const wy: number = way[at + 1]!;
      const wz: number = way[at + 2]!;
      const [fx, fy, fz]: AutoMovieVector3Tuple = faceHumanHair(
        wx - centre[0],
        wy - centre[1],
        wz - centre[2],
      );
      // Hair under the mass is inside, so the way out of the head is searched to its end.
      let closed: boolean = false;
      for (let off: number = -APART; !closed; off += cell) {
        const cx: number = Math.round((wx + off * fx - ox0) * invCell);
        if (cx < 0 || cx >= wGrid) break;
        const cy: number = Math.round((wy + off * fy - oy0) * invCell);
        if (cy < 0 || cy >= hGrid) break;
        const cz: number = Math.round((wz + off * fz - oz0) * invCell);
        if (cz < 0 || cz >= dGrid) break;
        closed = density[cx + wGrid * (cy + hGrid * cz)]! >= threshold;
      }
      if (!closed) ++apart;
    }
    return apart / last;
  }
}

/** Density that only a quarter of the cells with hair pass, zero where none has any. */
function usual(density: Float32Array): number {
  let count: number = 0;
  for (let i: number = 0; i < density.length; ++i)
    if (density[i]! > 1e-6) ++count;
  if (count === 0) return 0;
  const occupied: Float32Array = new Float32Array(count);
  let write: number = 0;
  for (let i: number = 0; i < density.length; ++i) {
    const v: number = density[i]!;
    if (v > 1e-6) occupied[write++] = v;
  }
  const target: number = Math.floor(0.753 * count);
  let left: number = 0;
  let right: number = count - 1;
  while (left < right) {
    const mid: number = (left + right) >>> 1;
    const pivot: number = medianOfThree(occupied[left]!, occupied[mid]!, occupied[right]!);
    let i: number = left;
    let j: number = right;
    while (i <= j) {
      while (occupied[i]! < pivot) ++i;
      while (occupied[j]! > pivot) --j;
      if (i <= j) {
        const tmp: number = occupied[i]!;
        occupied[i] = occupied[j]!;
        occupied[j] = tmp;
        ++i;
        --j;
      }
    }
    if (target <= j) right = j;
    else if (target >= i) left = i;
    else break;
  }
  return occupied[target]!;
}

function medianOfThree(a: number, b: number, c: number): number {
  if (a < b) return b < c ? b : a < c ? c : a;
  return a < c ? a : b < c ? c : b;
}

/** Weight of a piece of hair, by its place from the middle of the head and along itself. */
function weigh(ahead: number, up: number, along: number): number {
  const front: number = share((-0.06 - up) / 0.09) * share(ahead / 0.04);
  const crown: number = share((up - 0.037) / 0.033);
  const back: number = share((0.04 - ahead) / 0.08);
  const ear: number = Math.max(0, 1 - Math.abs(up + 0.02) / 0.07) *
    Math.max(0, 1 - Math.abs(ahead) / 0.08);
  const taper: number = share(4 * (0.97 + 0.05 * front - along));
  return taper * taper * (1 + 2.7 * back + 3 * front + 2.8 * crown + 2.8 * ear);
}

/** Smooth the net in place, with a step back after each step in, and take its normals. */
function smooth(
  positions: Float64Array,
  indices: readonly number[],
): Float64Array {
  const count: number = positions.length / 3;
  const sums: Float64Array = new Float64Array(3 * count);
  const degrees: Uint16Array = new Uint16Array(count);
  for (const step of [0.38, -0.18, 0.34, -0.16]) {
    sums.fill(0);
    degrees.fill(0);
    indices.forEach((a: number, j: number): void => {
      const b: number = indices[j % 3 === 2 ? j - 2 : j + 1]!;
      ++degrees[a]!;
      for (let axis: number = 0; axis < 3; ++axis)
        sums[3 * a + axis]! += positions[3 * b + axis]!;
    });
    for (let i: number = 0; i < positions.length; ++i) {
      const degree: number = degrees[Math.floor(i / 3)]!;
      if (degree > 0)
        positions[i]! += step * (sums[i]! / degree -
        positions[i]!);
    }
  }
  const normals: Float64Array = new Float64Array(3 * count);
  for (let at: number = 0; at < indices.length; at += 3) {
    const [a, b, c]: number[] = [
      3 * indices[at]!,
      3 * indices[at + 1]!,
      3 * indices[at + 2]!,
    ];
    const u: number[] = [0, 1, 2].map(
      (k: number): number => positions[b! + k]! - positions[a! + k]!,
    );
    const v: number[] = [0, 1, 2].map(
      (k: number): number => positions[c! + k]! - positions[a! + k]!,
    );
    const cross: number[] = [
      u[1]! * v[2]! - u[2]! * v[1]!,
      u[2]! * v[0]! - u[0]! * v[2]!,
      u[0]! * v[1]! - u[1]! * v[0]!,
    ];
    for (const corner of [a!, b!, c!])
      for (let k: number = 0; k < 3; ++k)
      normals[corner +
      k]! += cross[k]!;
  }
  for (let i: number = 0; i < count; ++i) {
    const norm: number = AutoMovieGeometryMath.hypot(normals[3 * i]!, normals[3 * i + 1]!, normals[3 * i + 2]!) ||
      1;
    for (let k: number = 0; k < 3; ++k) normals[3 * i + k]! /= norm;
  }
  return normals;
}

/** Bin every corner into horizontal 55 mm cells keyed by packed integers so `hem` scans only its 3x3 neighbourhood. */
function indexHem(
  places: readonly AutoMovieVector3Tuple[],
): Map<number, number[]> {
  const grid: Map<number, number[]> = new Map();
  for (let i: number = 0; i < places.length; ++i) {
    const [x, , z]: AutoMovieVector3Tuple = places[i]!;
    const key: number = packHemCell(Math.floor(x / HEM_SPAN), Math.floor(z / HEM_SPAN));
    let bucket: number[] | undefined = grid.get(key);
    if (bucket === undefined) {
      bucket = [];
      grid.set(key, bucket);
    }
    bucket.push(i);
  }
  return grid;
}

function packHemCell(cx: number, cz: number): number {
  return (cx + HEM_CELL_BIAS) * HEM_CELL_STRIDE + (cz + HEM_CELL_BIAS);
}

const HEM_CELL_BIAS: number = 16384;
const HEM_CELL_STRIDE: number = 32768;

/**
 * How much of the core shows at a corner, less toward the hem. One shorter lock near it
 * leaves no hole, for the hem is the lowest within 55 millimetres.
 *
 * The source shows all that lies above the ears, for none of its cuts ends there. Here only a
 * corner whose hairs end near it belongs to a hem, and the forehead under long hair does not.
 * A shorter cut thins out over a shorter way.
 *
 * @param tip Mean way from here to the tips of the hairs that make the core, metres.
 * @param reach Mean length of those hairs, metres.
 */
function hem(
  places: readonly AutoMovieVector3Tuple[],
  grid: ReadonlyMap<number, readonly number[]>,
  i: number,
  tip: number,
  reach: number,
): number {
  const [x, y, z]: AutoMovieVector3Tuple = places[i]!;
  const length: number = Math.min(1, reach / LONG);
  let level: number = y;
  const cx: number = Math.floor(x / HEM_SPAN);
  const cz: number = Math.floor(z / HEM_SPAN);
  const spanSq: number = HEM_SPAN * HEM_SPAN;
  for (let dz: number = -1; dz <= 1; ++dz)
    for (let dx: number = -1; dx <= 1; ++dx) {
      const bucket: readonly number[] | undefined = grid.get(
        packHemCell(cx + dx, cz + dz),
      );
      if (bucket === undefined) continue;
      for (let b: number = 0; b < bucket.length; ++b) {
        const [ox, oy, oz]: AutoMovieVector3Tuple = places[bucket[b]!]!;
        if (oy >= level) continue;
        const dxGap: number = ox - x;
        const dzGap: number = oz - z;
        const gap: number = dxGap * dxGap + dzGap * dzGap;
        if (gap < spanSq) level = Math.min(level, oy + 0.4 * Math.sqrt(gap));
      }
    }
  const back: number = 1 - U.smoothstepBetween(-0.07, 0, x);
  const fade: number = length * (0.14 - 0.035 * back);
  // Short cuts rest on the upper crown rather than hanging as a free curtain hem.
  const crownHold: number = U.smoothstepBetween(0.08, 0.34, y / HEAD_RADIUS) *
    (1 -
    U.smoothstepBetween(0.5, 0.85, reach / HEAD_RADIUS));
  return 1 -
    (1 -
    crownHold) * (0.98 -
    0.02 * back) * (1 -
    U.smoothstepBetween(fade, 2 * fade, tip)) * (1 -
    U.smoothstepBetween(0, fade, y - level));
}

/** Horizontal search radius for the local hem level, metres. */
const HEM_SPAN: number = 0.055;

/** Leave out the vertices that no triangle uses, those whose twins took all of theirs. */
function compact(
  { positions, normals, colors, uvs, indices }: {
    readonly positions: readonly number[]; readonly normals: readonly number[]; readonly colors: readonly number[];
    readonly uvs: readonly number[]; readonly indices: readonly number[]; readonly skin: null;
  },
): IAutoMovieMesh {
  const names: Map<number, number> = new Map();
  const renamed: number[] = indices.map((i: number): number => {
    let name: number | undefined = names.get(i);
    if (name === undefined) names.set(i, name = names.size);
    return name;
  });
  const used: number[] = [...names.keys()];
  const take = (values: readonly number[], width: number): number[] =>
    used.flatMap((i: number): readonly number[] =>
      values.slice(width * i, width * (i + 1)),
    );
  return {
    positions: take(positions, 3),
    normals: take(normals, 3),
    colors: take(colors, 3),
    uvs: take(uvs, 2),
    indices: renamed,
    skin: null,
  };
}

function share(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Derived: breadth over which `bakeHumanHairLocks` spreads one hair, 0.8 millimetres to either side, metres. */
const APART: number = 0.0016;

/** Depth over which the weight of a hair falls to a third under the outermost, metres. */
const OUTER: number = 0.005;

/** Derived: three of those depths, beyond which a hair counts for nothing, metres. */
const DEEP: number = 0.015;

/** Distance of the source's strips over its core, from an eighth of their length on, metres. */
const GAP: number = 0.0024;

/**
 * Derived: way of a hair over which the core lets its strips enter where they are opaque,
 * 0.018 of a 20 cm guide length (3.6 mm). It is a place on the scalp and grows with no hair.
 */
const ENTRY: number = 0.0036;

/** Derived: length of the source's long hair, over which the width of its hem stands, metres. */
const LONG: number = 0.3;

/**
 * Derived: way from the pole of the chart in which the directions of the hair turn faster
 * than its corners can follow, four corners of the finest net, metres.
 */
const POLE: number = 0.014;
