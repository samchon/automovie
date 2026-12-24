import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRandom,
} from "@automovie/geometry";

import type { IHumanSkinMarkDraws } from "./IHumanSkinMarkDraws";
import type { IHumanSkinMarkField } from "./IHumanSkinMarkField";
import type { IHumanSkinMarkSurface } from "./IHumanSkinMarkSurface";

/**
 * Draw one field's marks on one rest skin.
 *
 * Every triangle draws a Poisson count for the full amount from its own uniform
 * number. The count of a smaller mean never exceeds that of a larger one from
 * the same number, so each mark has one amount at which it arrives, and the
 * field keeps the marks that the authored amount has reached. More amount or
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
 * uniformly. Skin whose weight is zero therefore holds no centre.
 *
 * Diameters spread log-uniformly from the largest over the spread to the largest.
 *
 * Every draw reads Philox4x32-10 keyed by the seed and the field's stream, at a
 * counter naming a triangle's material address, or the whole-body ordinal for a
 * drawn population. The purpose of a draw is the counter's last word, so size,
 * place, outline and strength never disturb one another.
 *
 * @param surface The skin in canonical order.
 * @param field The kind.
 * @param weights Its admitted weights per vertex.
 * @reference Salmon et al. 2011, "Parallel random numbers: as easy as 1, 2, 3",
 *   SC11, the generator.
 * @reference Humanoit, src/skin/identity-material.js at ab8ca9cf (MIT): one
 *   independent rank per spot that the density only reveals, and a strength per
 *   spot.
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

  if (field.population.type === "drawn") {
    const count: number = field.population.count;
    const cumulative: Float64Array = new Float64Array(order.length);
    let total: number = 0;
    for (let r: number = 0; r < order.length; ++r) {
      const i: number = order[r]!;
      const sum: number = sumOf(i);
      if (sum > 0) total += (areaOf(i) * sum) / 3;
      cumulative[r] = total;
    }
    // Without eligible area no mark can honour the expectation; none is drawn.
    if (total <= 0) return out;
    const whole: number = Math.floor(count);
    const extra: number =
      uniform(AutoMovieGeometryRandom.philox4x32([0, 0, 0, COUNT_DRAW], stream)[0]) < count - whole
        ? 1
        : 0;
    for (let j: number = 0; j < whole + extra; ++j) {
      const block: [number, number, number, number] =
        AutoMovieGeometryRandom.philox4x32([0, 0, j, PLACE_DRAW], stream);
      const target: number = uniform(block[0]) * total;
      let low: number = 0;
      let high: number = order.length - 1;
      while (low < high) {
        const mid: number = (low + high) >>> 1;
        if (cumulative[mid]! > target) high = mid;
        else low = mid + 1;
      }
      append(
        order[low]!,
        j,
        1,
        1,
        uniform(block[1]),
        uniform(block[2]),
        uniform(block[3]),
        uniform(
          AutoMovieGeometryRandom.philox4x32([0, 0, j, SIZE_DRAW], stream)[0],
        ),
      );
    }
    return out;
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
      if (field.irregularity > 0)
        out.outline.push(
          OUTLINE_SPAN * uniform(own[1]), OUTLINE_SPAN * uniform(own[2]), OUTLINE_SPAN * uniform(own[3]),
        );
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

  /** Visit every mark of one full density with the amount at which it arrives. */
  function arrive(
    perSquareCm: number,
    visit: (i: number, k: number, arrival: number) => void,
  ): void {
    // At the full amount every drawn mark is there, so no arrival is needed.
    const known: boolean = field.fade === 0 && field.amount === 1;
    for (let r: number = 0; r < order.length; ++r) {
      const i: number = order[r]!;
      const sum: number = sumOf(i);
      if (sum === 0) continue;
      const mean: number = (perSquareCm * areaOf(i) * sum) / 3;
      if (mean <= 0) continue;
      const parts: number = Math.ceil(mean / POISSON_CHUNK_MEAN);
      const part: number = mean / parts;
      let k: number = 0;
      for (let chunk: number = 0; chunk < parts; ++chunk) {
        const u: number = uniform(
          AutoMovieGeometryRandom.philox4x32([key[2 * i]!, key[2 * i + 1]!, chunk, COUNT_DRAW], stream)[0],
        );
        const count: number = countPoisson(part, u);
        for (let n: number = 0; n < count; ++n, ++k)
          visit(i, k, known ? 0 : arrivePoisson(part, n, u));
      }
    }
  }

  if (field.population.type === "density") {
    arrive(
      field.population.perSquareCm,
      (i: number, k: number, arrival: number): void => {
        if (arrival < field.amount) admit(i, k, arrival);
      },
    );
    return out;
  }

  const count: number = field.population.count;
  let total: number = 0;
  for (let r: number = 0; r < order.length; ++r) {
    const sum: number = sumOf(order[r]!);
    if (sum > 0) total += (areaOf(order[r]!) * sum) / 3;
  }
  if (total <= 0) return out;
  // Enough candidates that a short draw is rare; a short one is drawn denser.
  let mean: number = count + 6 * Math.sqrt(count) + 12;
  let candidates: [number, number, number][] = [];
  for (; candidates.length < count; mean *= 2) {
    candidates = [];
    arrive(mean / total, (i: number, k: number, arrival: number): void => {
      candidates.push([i, k, arrival]);
    });
  }
  candidates.sort((
    a: [number, number, number], b: [number, number, number],
  ): number => a[2] - b[2]);
  for (let j: number = 0; j < count && j / count < field.amount; ++j)
    admit(candidates[j]![0], candidates[j]![1], j / count);
  return out;
}

/**
 * The Poisson count of one mean at one uniform number, by sequential search of
 * the inverse. For a fixed number it never falls as the mean grows.
 *
 * @reference Devroye 1986, "Non-Uniform Random Variate Generation", X.3.
 */
function countPoisson(mean: number, u: number): number {
  let k: number = 0;
  let p: number = Math.exp(-mean);
  let cdf: number = p;
  // The probability underflows long before rounding could stall the sum.
  while (u > cdf && p > 0) {
    ++k;
    p *= mean / k;
    cdf += p;
  }
  return k;
}

/**
 * Share of a mean at which `countPoisson` first counts mark `n` at the number
 * `u`: the root of `P(count <= n) = u`, which falls as the share grows.
 */
function arrivePoisson(mean: number, n: number, u: number): number {
  if (n === 0) return -Math.log(u) / mean;
  let low: number = 0;
  let high: number = 1;
  for (let step: number = 0; step < BISECTIONS; ++step) {
    const middle: number = 0.5 * (low + high);
    let p: number = Math.exp(-middle * mean);
    let cdf: number = p;
    for (let k: number = 1; k <= n; ++k) {
      p *= (middle * mean) / k;
      cdf += p;
    }
    if (u > cdf) high = middle;
    else low = middle;
  }
  return 0.5 * (low + high);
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
  const raw: number = 0.5 + Math.cos((Math.acos(1 - 2 * u1) + 4 * Math.PI) / 3);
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

/** Counter's last word for count draws. */
const COUNT_DRAW: number = 0;

/** Counter's last word for centre draws, with the size of a triangle's own mark. */
const PLACE_DRAW: number = 1;

/** Counter's last word for the size of a mark drawn over the body. */
const SIZE_DRAW: number = 2;

/** Counter's last word for the strength and the outline of one mark. */
const CHARACTER_DRAW: number = 3;

/** Own: extent of the outline noise that marks are strewn over, in mark radii. */
const OUTLINE_SPAN: number = 64;

/** Halvings that put an arrival within 1e-9 of the full amount. */
const BISECTIONS: number = 30;

/**
 * Largest Poisson mean one inversion draws; a convention bounding the search
 * and keeping `exp(-mean)` far from underflow. Independent Poisson parts sum to
 * the Poisson of the whole mean exactly.
 */
const POISSON_CHUNK_MEAN: number = 32;

/** Square centimetres per square metre. */
const SQUARE_CM_PER_SQUARE_M: number = 10000;
