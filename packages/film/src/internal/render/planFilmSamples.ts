import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieFilmOptics,
  IAutoMoviePlanFilmSamples,
} from "@automovie/interface";

import { productRatio } from "../arithmetic/productRatio";

/** Height of the full-frame 36 × 24 mm gate, in metres. */
const GATE_HEIGHT: number = 0.024;

/** The golden ratio's conjugate, `(√5 − 1) / 2`. */
const GOLDEN: number = (Math.sqrt(5) - 1) / 2;

/**
 * Maximum representable JavaScript array length (`2^32 - 1`), bounding
 * `planFilmSamples` so `Array.from({ length: count })` cannot fail on safe
 * integers `>= 2^32` and modular addition `currentPoint + stride` stays exact
 * in binary64.
 */
const MAX_SAMPLES: number = 0xffff_ffff;

/**
 * Plan the sub-frame shutter and lens samples a directly rendered frame
 * averages with equal weight (Hammersley set, Shirley & Chiu 1997 concentric
 * disk map, Cook et al. 1984 decorrelated shutter-lens permutation).
 */
export function planFilmSamples(
  props: IAutoMoviePlanFilmSamples.IProps,
): IAutoMoviePlanFilmSamples.ISample[] {
  const count: number | undefined = props.optics.samples;
  if (count === undefined)
    throw new Error("planAutoMovieFilmSamples: the optics set no samples.");
  if (!Number.isInteger(count) || count < 2 || count > MAX_SAMPLES)
    throw new Error(
      "planAutoMovieFilmSamples: samples must be an integer within [2, 4294967295].",
    );
  if (props.fps <= 0 || props.fps === Infinity)
    throw new Error(
      "planAutoMovieFilmSamples: fps must be within (0, Infinity).",
    );
  if (props.fovY <= 0 || props.fovY >= 180)
    throw new Error("planAutoMovieFilmSamples: fovY must be within (0, 180).");

  const interval: number =
    props.optics.shutter === undefined
      ? 0
      : props.optics.shutter.angle / 360 / props.fps;
  const lens: IAutoMovieFilmOptics.ILens | undefined = props.optics.lens;
  let radius: number = 0;
  if (lens) {
    const tangent: number = AutoMovieGeometryMath.tan(
      (props.fovY * Math.PI) / 360,
    );
    const focal: number = GATE_HEIGHT / 2 / tangent;
    // A focal length overflow implies a half angle so small that
    // tan(x) rounds to x. Keep the angle in degrees through the quotient.
    radius =
      focal < Infinity
        ? focal / lens.fNumber / 2
        : productRatio([GATE_HEIGHT, 90], [props.fovY, Math.PI, lens.fNumber]);
  }
  const stride: number = coprimeNear(count, count * GOLDEN);
  let currentPoint: number = Math.floor(count / 2);
  return Array.from(
    { length: count },
    (_: unknown, k: number): IAutoMoviePlanFilmSamples.ISample => {
      let seconds: number = props.seconds;
      if (props.optics.shutter !== undefined) {
        const midpoint: number = count - k - 0.5;
        const offset: number = interval * midpoint;
        // Detect overflow in the midpoint product before division by the count.
        seconds -=
          offset < Infinity
            ? offset / count
            : productRatio(
                [props.optics.shutter.angle, midpoint],
                [360, props.fps, count],
              );
      }
      if (lens === undefined) return { seconds, point: null, eye: null };
      let point: number;
      if (props.optics.shutter === undefined) {
        point = k;
      } else {
        point = currentPoint;
        const next: number = currentPoint + stride;
        currentPoint = next >= count ? next - count : next;
      }
      const [x, y]: [number, number] = concentricDisk(
        point / count,
        radicalInverse(point),
      );
      return { seconds, point, eye: { x: x * radius, y: y * radius } };
    },
  );
}

/** Base-2 radical inverse of a non-negative integer. */
function radicalInverse(index: number): number {
  let value: number = 0;
  let weight: number = 0.5;
  for (let rest: number = index; rest > 0; rest = Math.floor(rest / 2)) {
    value += (rest % 2) * weight;
    weight /= 2;
  }
  return value;
}

/** Shirley and Chiu's concentric map of the unit square onto the unit disk. */
function concentricDisk(u: number, v: number): [number, number] {
  const a: number = 2 * u - 1;
  const b: number = 2 * v - 1;
  if (a === 0 && b === 0) return [0, 0];
  const [r, phi]: [number, number] =
    Math.abs(a) > Math.abs(b)
      ? [a, (Math.PI / 4) * (b / a)]
      : [b, Math.PI / 2 - (Math.PI / 4) * (a / b)];
  return [
    r * AutoMovieGeometryMath.cos(phi),
    r * AutoMovieGeometryMath.sin(phi),
  ];
}

/**
 * The integer nearest `target` within `[1, count]` that is coprime to `count`,
 * breaking ties downward so `k -> a * k mod count` is a permutation.
 */
function coprimeNear(count: number, target: number): number {
  if (!Number.isInteger(count) || count < 1 || count > MAX_SAMPLES)
    throw new RangeError(
      "coprimeNear: count must be an integer within [1, 4294967295].",
    );
  let lo: number = Math.min(count, Math.floor(target));
  let hi: number = Math.max(1, Math.floor(target) + 1);
  while (lo >= 1 || hi <= count) {
    const pickLo: boolean =
      lo >= 1 && (hi > count || target - lo <= hi - target);
    const candidate: number = pickLo ? lo-- : hi++;
    if (gcd(candidate, count) === 1) return candidate;
  }
  return 1;
}

/** Greatest common divisor of two positive integers. */
function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}
