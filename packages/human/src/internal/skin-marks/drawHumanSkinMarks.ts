import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRandom,
} from "@automovie/geometry";

import type { IHumanPlacedSkinMark } from "./IHumanPlacedSkinMark";
import type { IHumanSkinMarkDraws } from "./IHumanSkinMarkDraws";
import type { IHumanSkinMarkField } from "./IHumanSkinMarkField";
import type { IHumanSkinMarkSurface } from "./IHumanSkinMarkSurface";
import { arriveHumanSkinMarks } from "./arriveHumanSkinMarks";

/**
 * Draw one field's marks on one rest skin.
 *
 * The marks of every triangle arrive as a Poisson process over the amount, so each
 * mark has one amount at which it arrives, and the
 * field draws the marks that the authored amount has reached. More amount or
 * density therefore adds marks and moves none. Over `fade` a mark comes in from
 * nothing, by its depth or, in a field that spreads, by its size, so the skin
 * changes smoothly with the amount.
 *
 * A ranked population takes the marks that arrive first over the whole body
 * until its count is full. Mark `j` of `n` then arrives at the amount `j / n`, so
 * any amount above zero shows one. A triangle's area moves only its own
 * arrivals, so another body shape keeps nearly the whole pattern.
 *
 * A centre follows the interpolated weight exactly. A corner is chosen in
 * proportion to its weight, then the point is drawn from that corner's linear
 * density, a Dirichlet(2, 1, 1) law: the corner's barycentric coordinate is
 * Beta(2, 2) by its closed-form quantile and the other two split the rest
 * uniformly. Skin whose weight is zero therefore holds no centre. A mark put at a place
 * stands there, and only its outline is drawn.
 *
 * Diameters spread log-uniformly from the largest over the spread to the largest.
 *
 * Every draw reads Philox4x32-10 keyed by the seed and the field's stream, at a
 * counter naming a triangle's material address. The purpose of a draw is the counter's last word, so size,
 * place, outline and strength never disturb one another.
 *
 * @param surface The skin in canonical order.
 * @param field The kind.
 * @param weights Its admitted weights per vertex.
 * @reference Salmon et al. 2011, "Parallel random numbers: as easy as 1, 2, 3",
 *   SC11, the generator.
 * @reference [Humanoit](https://github.com/azakhary/humanoit): one independent rank per
 *   spot that the density only reveals, and a strength per spot
 */
export function drawHumanSkinMarks(
  surface: IHumanSkinMarkSurface,
  field: IHumanSkinMarkField,
  weights: Float64Array,
): IHumanSkinMarkDraws {
  const { rest, corners, triangles, key, slots, order }: IHumanSkinMarkSurface = surface;
  const stream: readonly [number, number] = [field.seed, field.stream];
  const closed: Uint8Array | undefined = field.closed;
  const out: IHumanSkinMarkDraws = {
    address: [],
    ordinal: [],
    triangle: [],
    weights: [],
    centre: [],
    radius: [],
    share: [],
    outline: [],
  };
  const beta: [number, number, number] = [0, 0, 0];

  /** Vertex of canonical corner `s` of listed triangle `i`. */
  function vertexOf(i: number, s: number): number {
    return corners[3 * triangles[i]! + slots[3 * i + s]!]!;
  }

  /** Rest area of listed triangle `i` in canonical corner order, cm^2. */
  function areaOf(i: number): number {
    const a: number = 3 * vertexOf(i, 0);
    const b: number = 3 * vertexOf(i, 1);
    const c: number = 3 * vertexOf(i, 2);
    const ux: number = rest[b]! - rest[a]!;
    const uy: number = rest[b + 1]! - rest[a + 1]!;
    const uz: number = rest[b + 2]! - rest[a + 2]!;
    const vx: number = rest[c]! - rest[a]!;
    const vy: number = rest[c + 1]! - rest[a + 1]!;
    const vz: number = rest[c + 2]! - rest[a + 2]!;
    const nx: number = uy * vz - uz * vy;
    const ny: number = uz * vx - ux * vz;
    const nz: number = ux * vy - uy * vx;
    return 0.5 *
      Math.sqrt(nx * nx + ny * ny + nz * nz) *
      SQUARE_CM_PER_SQUARE_M;
  }

  /** Summed corner weights of listed triangle `i`. */
  function sumOf(i: number): number {
    if (closed !== undefined && closed[triangles[i]!] === 1) return 0;
    return weights[vertexOf(i, 0)]! +
      weights[vertexOf(i, 1)]! +
      weights[vertexOf(i, 2)]!;
  }

  /** Append a mark of listed triangle `i`, placed by three uniform numbers, at a share `grown` of its diameter. */
  function append(
    i: number, ordinal: number, share: number, grown: number,
    u0: number, u1: number, u2: number, size: number,
  ): void {
    const a: number = vertexOf(i, 0);
    const b: number = vertexOf(i, 1);
    const c: number = vertexOf(i, 2);
    place(weights[a]!, weights[b]!, weights[c]!, u0, u1, u2, beta);
    for (let axis: number = 0; axis < 3; ++axis)
      out.centre.push(
        beta[0] * rest[3 * a + axis]! +
          beta[1] * rest[3 * b + axis]! +
          beta[2] * rest[3 * c + axis]!,
      );
    const held: [number, number, number] = [0, 0, 0];
    held[slots[3 * i]!] = beta[0];
    held[slots[3 * i + 1]!] = beta[1];
    held[slots[3 * i + 2]!] = beta[2];
    out.weights.push(held[0], held[1], held[2]);
    out.triangle.push(triangles[i]!);
    out.address.push(key[2 * i]!, key[2 * i + 1]!);
    out.ordinal.push(ordinal);
    out.radius.push(
      0.5 * grown * field.diameterMm * AutoMovieGeometryMath.pow(field.spread, size - 1),
    );
    out.share.push(share);
  }

  if (field.population.type === "placed") {
    field.population.marks.forEach((
      { triangle, weights: held, diameterMm }: IHumanPlacedSkinMark,
      j: number,
    ): void => {
      for (let axis: number = 0; axis < 3; ++axis)
        out.centre.push(held.reduce((
          sum: number,
          weight: number,
          k: number,
        ): number =>
          sum + weight * rest[3 * corners[3 * triangle + k]! + axis]!, 0));
      out.weights.push(...held);
      out.triangle.push(triangle);
      out.address.push(0, 0);
      out.ordinal.push(j);
      out.radius.push(diameterMm / 2);
      out.share.push(1);
      if (field.irregularity > 0)
        shift(AutoMovieGeometryRandom.philox4x32([0, 0, j, CHARACTER_DRAW], stream));
    });
    return out;
  }

  /** Lay the outline of a mark on its own place of the noise. */
  function shift(own: readonly [number, number, number, number]): void {
    out.outline.push(
      OUTLINE_SPAN * uniform(own[1]),
      OUTLINE_SPAN * uniform(own[2]),
      OUTLINE_SPAN * uniform(own[3]),
    );
  }

  /**
   * Append the mark of draw index `k` of listed triangle `i` that arrives at one
   * amount.
   */
  function admit(i: number, k: number, arrival: number): void {
    const came: number = field.fade === 0
      ? 1
      : Math.min(1, (field.amount - arrival) / field.fade);
    if (came <= 0) return;
    const lo: number = key[2 * i]!;
    const hi: number = key[2 * i + 1]!;
    const block: [number, number, number, number] =
      AutoMovieGeometryRandom.philox4x32([lo, hi, k, PLACE_DRAW], stream);
    let strength: number = 1;
    if (field.variation > 0 || field.irregularity > 0) {
      const own: [number, number, number, number] =
        AutoMovieGeometryRandom.philox4x32([lo, hi, k, CHARACTER_DRAW], stream);
      strength = 1 - field.variation * uniform(own[0]);
      if (field.irregularity > 0) shift(own);
    }
    append(
      i,
      k,
      field.spreads === true ? strength : came * strength,
      field.spreads === true ? came : 1,
      uniform(block[0]),
      uniform(block[1]),
      uniform(block[2]),
      uniform(block[3]),
    );
  }

  /** Visit the marks of one full density that arrive before the amount `until`. */
  function arrive(
    perSquareCm: number,
    until: number,
    visit: (i: number, k: number, arrival: number) => void,
    areas?: Float64Array,
  ): void {
    for (let r: number = 0; r < order.length; ++r) {
      const i: number = order[r]!;
      const sum: number = sumOf(i);
      if (sum === 0) continue;
      const mean: number = (perSquareCm * (areas ? areas[i]! : areaOf(i)) * sum) / 3;
      if (mean <= 0) continue;
      arriveHumanSkinMarks(
        mean,
        until,
        (block: number): number[] =>
          AutoMovieGeometryRandom.philox4x32([key[2 * i]!, key[2 * i + 1]!, block, ARRIVAL_DRAW], stream).map(uniform),
        (k: number, arrival: number): void => visit(i, k, arrival),
      );
    }
  }

  if (field.population.type === "density") {
    arrive(field.population.perSquareCm, field.amount, admit);
    return out;
  }

  const count: number = field.population.count;
  // Mark `j` arrives at the amount `j / count`, so no later one is drawn.
  const needed: number = Math.min(count, Math.ceil(field.amount * count));
  if (needed <= 0) return out;
  // Ranked fields revisit the same triangles on every draw.
  const areas = new Float64Array(order.length);
  let total: number = 0;
  for (let r: number = 0; r < order.length; ++r) {
    const i: number = order[r]!;
    const sum: number = sumOf(i);
    if (sum <= 0) continue;
    const area: number = areaOf(i);
    areas[i] = area;
    total += (area * sum) / 3;
  }
  if (total <= 0) return out;
  // Enough candidates that a short draw is rare; a short one is drawn denser.
  let mean: number = needed + 6 * Math.sqrt(needed) + 12;
  let candidates: [number, number, number][] = [];
  for (; candidates.length < needed; mean *= 2) {
    candidates = [];
    arrive(
      mean / total,
      1,
      (i: number, k: number, arrival: number): void => {
        candidates.push([i, k, arrival]);
      },
      areas,
    );
  }
  candidates.sort((
    a: [number, number, number], b: [number, number, number],
  ): number => a[2] - b[2]);
  for (let j: number = 0; j < needed; ++j)
    admit(candidates[j]![0], candidates[j]![1], j / count);
  return out;
}

/**
 * Write a canonical barycentric point drawn with density proportional to the
 * linearly interpolated corner weights `wa`, `wb` and `wc`, not all zero.
 */
function place(
  wa: number,
  wb: number,
  wc: number,
  u0: number,
  u1: number,
  u2: number,
  out: [number, number, number],
): void {
  const pick: number = u0 * (wa + wb + wc);
  const corner: number = pick < wa ? 0 : pick < wa + wb ? 1 : 2;
  // The Beta(2, 2) quantile solves 3x^2 - 2x^3 = u; with x = 1/2 + cos(phi),
  // 4cos^3(phi) - 3cos(phi) = cos(3 phi) = 1 - 2u, whose root in [0, 1] takes
  // phi = (acos(1 - 2u) + 4 pi) / 3.
  const raw: number = 0.5 +
    AutoMovieGeometryMath.cos((AutoMovieGeometryMath.acos(1 - 2 * u1) + 4 * Math.PI) / 3);
  const x: number = raw <= 0 ? 0 : raw >= 1 ? 1 : raw;
  const first: number = (1 - x) * u2;
  const second: number = 1 - x - first;
  if (corner === 0) {
    out[0] = x;
    out[1] = first;
    out[2] = second;
  } else if (corner === 1) {
    out[0] = first;
    out[1] = x;
    out[2] = second;
  } else {
    out[0] = first;
    out[1] = second;
    out[2] = x;
  }
}

/** A 32-bit word as a uniform number strictly inside `(0, 1)`. */
function uniform(word: number): number {
  return (word + 0.5) / 4294967296;
}

/** Counter's last word for the ways between arrivals. */
const ARRIVAL_DRAW: number = 0;

/** Counter's last word for centre draws, with the size of a triangle's own mark. */
const PLACE_DRAW: number = 1;

/** Counter's last word for the strength and the outline of one mark. */
const CHARACTER_DRAW: number = 3;

/** Own: extent of the outline noise that marks are strewn over, in mark radii. */
const OUTLINE_SPAN: number = 64;

/** Square centimetres per square metre. */
const SQUARE_CM_PER_SQUARE_M: number = 10000;
