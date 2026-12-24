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
 * @reference UMA at ec4f46de402122ff0f99d7c590dcf7082ccda016 (MIT),
 *   OverlayPainter/Plugins/EyeIrisGeneratorPlugin.cs,
 *   `EyeIrisMaterial.Sample` in its mode that is clear outside the iris, ported with its
 *   default parameters. It measures the iris in units of the texture, and its roughness
 *   and height are left out; https://github.com/umasteeringgroup/UMA
 *
 * @param x Lateral place on the iris plane, iris radii from the gaze axis.
 * @param y Upward place, iris radii.
 * @param pixel Sample spacing, iris radii, positive.
 * @param pupil Pupil radius, iris radii.
 * @param palette Linear stroma and collarette albedo.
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
  seed: number,
  out: [number, number, number, number],
): void {
  const aa: number = Math.max(1e-5, pixel);
  const r: number = Math.hypot(x, y);
  if (r >= 1 + aa) {
    out[3] = 0;
    return;
  }
  const angle: number = Math.atan2(y, x);
  // Periodic circular coordinates avoid a seam at the branch cut.
  const broad: number = noiseHumanIris(
    Math.cos(angle) * 7 + r * 2,
    Math.sin(angle) * 7 + r * 2 * 0.37,
    SEED + seed + 31,
  );
  const jitteredAngle: number = angle +
    Math.PI +
    0.018 * Math.sin(r * 13 + broad * 4);
  const resolved: number =
    sampleRadial(jitteredAngle, FIBERS, 67, SEED + seed) * 0.7 +
    sampleRadial(jitteredAngle, FIBERS * 0.43, 91, SEED + seed) * 0.3;
  const fine: number = mix(
    resolved,
    0.5,
    smooth(0.4, 1.2, (aa * FIBERS) / (2 * Math.PI * Math.max(r, 0.1))),
  );
  const fiber: number = (fine - 0.5) * FIBER_CONTRAST;
  const rings: number = 0.5 + 0.5 * Math.sin(r * 36 + broad * 6 + fine * 2);
  const inner: number =
    COLLARETTE * (1 - smooth(pupil + 0.08, pupil + 0.4, r + broad * 0.055));
  const invFine: number = 1 - fine;
  const crypt: number =
    invFine * invFine * invFine *
    smooth(pupil + 0.04, pupil + 0.18, r) *
    (1 - smooth(0.55, 0.85, r));
  const outer: number = smooth(1 - LIMBAL, 1, r) * LIMBAL_DARKNESS;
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
    t * t * (3 - 2 * t),
  );
}

/** Fibres around the iris. */
const FIBERS: number = 180;

/** Contrast of the fibres. */
const FIBER_CONTRAST: number = 0.58;

/** Strength of the inner colour ring. */
const COLLARETTE: number = 0.38;

/** Width of the limbal ring, iris radii. */
const LIMBAL: number = 0.085;

/** Darkness of the limbal ring. */
const LIMBAL_DARKNESS: number = 0.75;

/** Albedo of the pupil. */
const PUPIL: number = 0.001;

/** Seed of the source's pattern. */
const SEED: number = 1731;

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Hermite step from `a` to `b`. */
function smooth(a: number, b: number, value: number): number {
  const t: number = Math.max(
    0,
    Math.min(1, (value - a) / Math.max(1e-7, b - a)),
  );
  return t * t * (3 - 2 * t);
}
