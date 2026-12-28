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
 * `prepareFilmSamples` so `Array.from({ length: count })` cannot fail on safe
 * integers `>= 2^32` and modular addition `currentPoint + stride` stays exact
 * in binary64.
 */
const MAX_SAMPLES: number = 0xffff_ffff;

/**
 * Prepare a reusable sub-frame shutter and lens sample planner for fixed
 * `optics`, `fps`, and `fovY` so the Hammersley permutation, base-2 radical
 * inverse, Shirley & Chiu concentric disk coordinates, aperture radius and
 * shutter offsets are computed once per plan rather than once per output frame.
 *
 * @reference Cook, Porter and Carpenter (1984), "Distributed ray tracing",
 *   SIGGRAPH: decorrelated shutter-lens permutation
 * @reference Shirley and Chiu (1997), "A low distortion map between disk and
 *   square", Journal of Graphics Tools: concentric unit-disk mapping
 */
export function prepareFilmSamples(
  props: Omit<IAutoMoviePlanFilmSamples.IProps, "seconds">,
): (seconds: number) => IAutoMoviePlanFilmSamples.ISample[] {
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

  const shutter: IAutoMovieFilmOptics.IShutter | undefined =
    props.optics.shutter;
  const interval: number =
    shutter === undefined ? 0 : shutter.angle / 360 / props.fps;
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

  const timeOffsets: Float64Array | null =
    shutter === undefined ? null : new Float64Array(count);
  // A lens alone visits k directly. A shutter permutes the full unsigned range.
  const points: Uint32Array | null =
    lens === undefined || shutter === undefined ? null : new Uint32Array(count);
  const eyeX: Float64Array | null =
    lens === undefined ? null : new Float64Array(count);
  const eyeY: Float64Array | null =
    lens === undefined ? null : new Float64Array(count);

  const stride: number =
    lens !== undefined && shutter !== undefined
      ? coprimeNear(count, count * GOLDEN)
      : 1;
  let currentPoint: number = Math.floor(count / 2);

  for (let k: number = 0; k < count; ++k) {
    if (timeOffsets !== null && shutter !== undefined) {
      const midpoint: number = count - k - 0.5;
      const offset: number = interval * midpoint;
      // Detect overflow in the midpoint product before division by the count.
      timeOffsets[k] =
        offset < Infinity
          ? offset / count
          : productRatio(
              [shutter.angle, midpoint],
              [360, props.fps, count],
            );
    }
    if (eyeX !== null && eyeY !== null) {
      let point: number;
      if (points === null) {
        point = k;
      } else {
        point = currentPoint;
        points[k] = point;
        const next: number = currentPoint + stride;
        currentPoint = next >= count ? next - count : next;
      }
      const [x, y]: [number, number] = concentricDisk(
        point / count,
        radicalInverse(point),
      );
      eyeX[k] = x * radius;
      eyeY[k] = y * radius;
    }
  }

  return (seconds: number): IAutoMoviePlanFilmSamples.ISample[] => {
    const out: IAutoMoviePlanFilmSamples.ISample[] = new Array(count);
    for (let k: number = 0; k < count; ++k) {
      const sampleSeconds: number =
        timeOffsets === null ? seconds : seconds - timeOffsets[k]!;
      out[k] =
        eyeX === null || eyeY === null
          ? { seconds: sampleSeconds, point: null, eye: null }
          : {
              seconds: sampleSeconds,
              point: points?.[k] ?? k,
              eye: { x: eyeX[k]!, y: eyeY[k]! },
            };
    }
    return out;
  };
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
  let x: number = a;
  let y: number = b;
  while (y !== 0) {
    const r: number = x % y;
    x = y;
    y = r;
  }
  return x;
}
