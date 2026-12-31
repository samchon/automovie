import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";

import type { IHumanEyePattern } from "./IHumanEyePattern";
import type { IHumanIrisPalette } from "./IHumanIrisPalette";
import { hashHumanIris } from "./hashHumanIris";
import { noiseHumanIris } from "./noiseHumanIris";

/**
 * Evaluate one point of an iris: its linear albedo, and how much of the point
 * the iris covers.
 *
 * The pupil is round, and the point is taken in iris radii, so the caller's globe sets
 * the physical size. `sampleHumanSclera` draws the white and its veins. The
 * cornea lies over the iris, and `bakeHumanEyeGloss` gives its roughness.
 *
 * The fibres and edges are filtered by `pixel`, so a sampling too coarse for a
 * fibre returns its mean instead of aliasing.
 *
 * @reference [UMA](https://github.com/umasteeringgroup/UMA): the sampling of its iris in
 *   the mode that is clear outside the iris, ported with its default parameters. It
 *   measures the iris in units of the texture, and its roughness and height are left out
 *
 * @param x Lateral place on the iris plane, iris radii from the gaze axis.
 * @param y Upward place, iris radii.
 * @param pixel Sample spacing, iris radii, positive.
 * @param pupil Pupil radius, iris radii.
 * @param palette Linear stroma and collarette albedo.
 * @param pattern Fibres, ring and edge of this eye.
 * @param seed Pattern of the person.
 * @param out Receives `[r, g, b, coverage]`. The colour is meaningful where
 *   coverage is positive.
 */
export function sampleHumanIris(
  x: number,
  y: number,
  pixel: number,
  pupil: number,
  palette: IHumanIrisPalette,
  { fibers, contrast, ring, limbalWidth, limbalDarkness }: Omit<IHumanEyePattern, "redness" | "vessels">,
  seed: number,
  out: [number, number, number, number],
): void {
  const aa: number = Math.max(1e-5, pixel);
  const r: number = Math.sqrt(x * x + y * y);
  if (r >= 1 + aa) {
    out[3] = 0;
    return;
  }
  // Periodic circular coordinates avoid a seam at the branch cut. The middle has no direction, and its angle is zero.
  const broad: number = noiseHumanIris(
    (r === 0 ? 1 : x / r) * 7 + r * 2,
    (r === 0 ? 0 : y / r) * 7 + r * 2 * 0.37,
    seed + 31,
  );
  const jitteredAngle: number = AutoMovieGeometryMath.atan2(y, x) +
    Math.PI +
    0.018 * AutoMovieGeometryMath.sin(r * 13 + broad * 4);
  const resolved: number =
    sampleRadial(jitteredAngle, fibers, 67, seed) * 0.7 +
    sampleRadial(jitteredAngle, fibers * 0.43, 91, seed) * 0.3;
  const fine: number = mix(
    resolved,
    0.5,
    smooth(0.4, 1.2, (aa * fibers) / (2 * Math.PI * Math.max(r, 0.1))),
  );
  const fiber: number = (fine - 0.5) * contrast;
  const rings: number = 0.5 +
    0.5 * AutoMovieGeometryMath.sin(r * 36 + broad * 6 + fine * 2);
  const inner: number =
    ring * (1 - smooth(pupil + 0.08, pupil + 0.4, r + broad * 0.055));
  const invFine: number = 1 - fine;
  const crypt: number =
    invFine * invFine * invFine *
    smooth(pupil + 0.04, pupil + 0.18, r) *
    (1 - smooth(0.55, 0.85, r));
  const outer: number = smooth(1 - limbalWidth, 1, r) * limbalDarkness;
  const gain: number =
    Math.max(0.1, 1 + fiber * 2.4 + (rings - 0.5) * 0.06 - crypt * 0.55) *
      (1 -
      outer);
  const black: number = 1 - smooth(pupil - aa, pupil + aa, r);
  out[0] =
    mix(mix(palette.stroma[0], palette.collarette[0], inner) * gain, PUPIL, black);
  out[1] =
    mix(mix(palette.stroma[1], palette.collarette[1], inner) * gain, PUPIL, black);
  out[2] =
    mix(mix(palette.stroma[2], palette.collarette[2], inner) * gain, PUPIL, black);
  out[3] = 1 - smooth(1 - aa, 1 + aa, r);
}

function sampleRadial(
  jitteredAngle: number,
  count: number,
  stream: number,
  seed: number,
): number {
  const n: number = Math.round(count);
  const phase: number = (jitteredAngle / (2 * Math.PI)) * n;
  const cell: number = Math.floor(phase);
  const t: number = phase - cell;
  const a: number = ((cell % n) + n) % n;
  return mix(
    hashHumanIris(a, stream, seed),
    hashHumanIris((a + 1) % n, stream, seed),
    AutoMovieGeometryUnitStepOperations.smoothstep(t),
  );
}

/** Albedo of the pupil. */
const PUPIL: number = 0.001;

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Hermite step from `a` to `b`. */
function smooth(a: number, b: number, value: number): number {
  const t: number = Math.max(
    0,
    Math.min(1, (value - a) / Math.max(1e-7, b - a)),
  );
  return AutoMovieGeometryUnitStepOperations.smoothstep(t);
}
