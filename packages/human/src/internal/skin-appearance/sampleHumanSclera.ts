import { smoothHumanRelief } from "../skin-relief/smoothHumanRelief";
import { hashHumanIris } from "./hashHumanIris";

/**
 * Evaluate the linear albedo of the white of an eye at one point.
 *
 * Port of the sclera and vein branch of UMA's `EyeIrisMaterial.Sample`, with its
 * default colours, vein strength, width and count. See `sampleHumanIris.ts` for
 * the revision and licence text. The iris of UMA's own layout spans about 0.11
 * of the image, which turns its vein width into iris radii.
 *
 * Three laws are added.
 *
 * - Veins are fainter above and below the iris than beside it, by the mean
 *   bulbar redness grades of 1.65 and 2.2 (Eye, doi:10.1038/sj.eye.6702295).
 * - The conjunctiva reddens the white toward the corners of the eye, by the
 *   ratio of conjunctiva to sclera in HumanGenProc's `ocular.rs`
 *   (SamG-Coder/HumanGenProc@63a1591eea, MIT). ESTIMATE: where it starts.
 * - ESTIMATE: the white loses 22 percent at the limbus over 0.12 iris radii.
 *
 * Behind the globe's equator, which no opening of the lids shows, the white
 * returns to the prepared colour.
 *
 * @param x Lateral place, iris radii from the gaze axis.
 * @param y Upward place, iris radii.
 * @param pixel Sample spacing, iris radii, positive.
 * @param equator Radius of the globe, iris radii.
 * @param sclera Linear albedo of the prepared eye material.
 * @param out Receives the linear albedo.
 */
export function sampleHumanSclera(
  x: number,
  y: number,
  pixel: number,
  equator: number,
  sclera: readonly [number, number, number],
  out: [number, number, number],
): void {
  const r: number = Math.hypot(x, y);
  const shown: number = 1 - smoothHumanRelief(equator, 1.15 * equator, r);
  if (shown === 0) {
    for (let c: number = 0; c < 3; ++c) out[c] = sclera[c]!;
    return;
  }
  const theta: number = (Math.atan2(y, x) + Math.PI) / (2 * Math.PI) * VEINS;
  const spread: number = VEINS / (2 * Math.PI) / Math.max(r, 0.1);
  const width: number = WIDTH * spread;
  const filter: number = Math.max(1e-5, pixel) * spread;
  let vessel: number = 0;
  for (let k: number = -1; k <= 1; ++k) {
    const cell: number = Math.floor(theta) + k;
    const key: number = ((cell % VEINS) + VEINS) % VEINS;
    const end: number = 1.05 + 0.65 * hashHumanIris(key, 7, SEED);
    const wave: number = 0.16 * Math.sin(r * 6 + 6 * hashHumanIris(key, 1, SEED)) +
      0.045 * Math.sin(r * 15 + key);
    const off: number = theta - (cell + 0.5 + wave);
    const branch: number = off - 0.6 * Math.max(0, r - 1.7);
    const line: number = 1 -
      smoothHumanRelief(width, width + filter, Math.min(Math.abs(off), Math.abs(branch)));
    vessel = Math.max(vessel, line * smoothHumanRelief(end, end + 0.3, r));
  }
  const beside: number = r === 0 ? 0 : (x / r) * (x / r);
  vessel *= STRENGTH * (0.75 + 0.25 * beside);
  const corner: number = smoothHumanRelief(1.1, 1.9, Math.abs(x));
  const shade: number = 1 - 0.22 * (1 - smoothHumanRelief(1, 1.12, r));
  for (let c: number = 0; c < 3; ++c) {
    const white: number = WHITE[c]! * (1 + corner * (CONJUNCTIVA[c]! - 1));
    const lit: number = sclera[c]! * shade * (white + (VEIN[c]! - white) * vessel);
    out[c] = sclera[c]! + (lit - sclera[c]!) * shown;
  }
}

/** UMA's default sclera, sRGB 0.91, 0.86 and 0.80, linear. */
const WHITE: readonly [number, number, number] = [0.8080, 0.7112, 0.6038];

/** UMA's default vein, sRGB 0.50, 0.08 and 0.065, linear. */
const VEIN: readonly [number, number, number] = [0.2140, 0.0072, 0.0054];

/** Conjunctiva over sclera. */
const CONJUNCTIVA: readonly [number, number, number] =
  [0.63 / 0.65, 0.51 / 0.58, 0.45 / 0.51];

/** UMA's vein count around the iris. */
const VEINS: number = 17;

/** UMA's default vein strength. */
const STRENGTH: number = 0.28;

/** UMA's default vein width of 0.001 of the image, iris radii. */
const WIDTH: number = 0.001 / 0.11;

/** UMA's default seed. Both globes share one pattern, as UMA's eyes do. */
const SEED: number = 1731;
