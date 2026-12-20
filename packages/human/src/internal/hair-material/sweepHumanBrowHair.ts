import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IHumanHairDraws } from "./IHumanHairDraws";

/**
 * Draw the path of one brow hair across its strip.
 *
 * Ported from `_sweep` in CharBaby's blender/brow_atlas.py at 047e164d (MIT,
 * Copyright (c) 2026 charbaby contributors). Hairs near the nose stand up, and
 * farther out they lie along the arch while some upper ones grow downward.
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
  const lower: boolean = draws.uniform(0, 1) <
    (0.1 + 0.61 * dispersion) * AutoMovieGeometryMath.pow(level, 2.3) * lateral;
  const height: number = draws.beta(1.9, 4.2) * 0.93 + 0.01;
  const start: number = lower ? 1 - height : height;
  const reach: number = Math.min(0.989 - root, Math.max(
    -0.006,
    (0.018 + 0.107 * lateral) * draws.uniform(0.6, 1.34) +
      draws.normal(0, 0.011 * dispersion),
  ));
  const swing: number = draws.normal(0, 0.009 * dispersion);
  const upward: number = draws.uniform(0.35, 0.93) *
    (1 - (0.34 - 0.11 * dispersion) * lateral) * (1 - 0.41 * level * lateral);
  const fall: number = lower
    ? -upward * Math.min(0.75, Math.max(0.05, 0.48 * dispersion))
    : upward;
  const stray: number = draws.normal(0, 0.12 * dispersion);
  return Array.from({ length: POINTS }, (_: unknown, i: number): [number, number] => {
    const t: number = i / (POINTS - 1);
    const arc: number = Math.sin(Math.PI * t);
    return [
      root + reach * t * (0.59 + 0.41 * t) + swing * arc,
      start + fall * (1.64 * t - 0.64 * t * t) + stray * t * t +
        (0.086 - 0.128 * lateral) * arc,
    ];
  });
}

/** Points on one hair. */
const POINTS: number = 21;
