import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IHumanHairDraws } from "./IHumanHairDraws";

/**
 * Draw the path of one brow hair across its strip.
 *
 * Combines CharBaby's strip parameterization (`blender/brow_atlas.py` at
 * 047e164d, MIT) with the anatomical converging brow hair stream from
 * `SamG-Coder/HumanGenProc@63a1591eea999e4c18aa57abc78348ad09da1212`
 * (`crates/procedural/src/brows.rs:170-184`, MIT License, Copyright (c) 2026
 * SamG-Coder and contributors): medial hairs sweep upward via a Gaussian
 * head lobe `exp(-(u/0.16)^2)`, upper-margin hairs angle gently downward and
 * lower-margin hairs angle upward to converge along the central brow ridge
 * (`-0.68 * band`), and lateral tail hairs taper smoothly downward (`-0.43 u^3`).
 *
 * @param root Place of the root along the brow, 0 at the nose end.
 * @param level Height of the strip among its siblings, 0 to 1.
 * @param dispersion Source's measure of how unruly the brow is.
 * @param draws Random numbers of the strip.
 * @returns Points from root to tip, in fractions of the strip's length and
 *   height.
 */
export function sweepHumanBrowHair(
  root: number,
  level: number,
  dispersion: number,
  draws: IHumanHairDraws,
): (readonly [x: number, y: number])[] {
  const lateral: number = 1 - Math.exp(-6 * root);
  const medialHead: number = Math.exp(-((root / 0.16) * (root / 0.16)));
  const band: number = 2 * level - 1;
  // Consume the same random stream cadence so density thinning keeps determinism.
  const lowerDraw: number = draws.uniform(0, 1);
  const height: number = draws.beta(1.9, 4.2) * 0.86 + 0.07;
  const converging: number =
    0.98 * medialHead - 0.68 * band - 0.43 * root * root * root;
  const lower: boolean =
    converging < 0 ||
    lowerDraw <
      (0.1 + 0.61 * dispersion) * AutoMovieGeometryMath.pow(level, 2.3) * lateral;
  const start: number = lower ? 1 - height : height;
  const reach: number = Math.min(0.989 - root, Math.max(
    -0.006,
    (0.018 + 0.107 * lateral) * (1 - 0.38 * medialHead) * draws.uniform(0.6, 1.34) +
      draws.normal(0, 0.011 * dispersion),
  ));
  const swing: number = draws.normal(0, 0.009 * dispersion);
  const magnitude: number = draws.uniform(0.35, 0.85) * (0.45 + 0.55 * Math.abs(converging));
  const fall: number = Math.sign(converging || (lower ? -1 : 1)) * magnitude;
  const stray: number = draws.normal(0, 0.1 * dispersion);
  return Array.from({ length: POINTS }, (_: unknown, i: number): [number, number] => {
    const t: number = i / (POINTS - 1);
    const arc: number = Math.sin(Math.PI * t);
    const rawY: number =
      start +
      fall * (1.5 * t - 0.5 * t * t) +
      stray * t * t +
      (0.086 - 0.128 * lateral) * arc;
    return [
      root + reach * t * (0.59 + 0.41 * t) + swing * arc,
      Math.min(0.96, Math.max(0.04, rawY)),
    ];
  });
}

/** Points on one hair. */
const POINTS: number = 21;
