import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Radius of a lash over that of its root.
 *
 * @reference HumanGenProc crates/procedural/src/brows.rs at 63a1591e (MIT), `attach`: the taper.
 *
 * @param along Place on the shaft, from zero at the root to one at the tip.
 */
export function taperHumanLash(along: number): number {
  const { pow }: typeof AutoMovieGeometryMath = AutoMovieGeometryMath;
  return 0.035 + 0.965 * pow(Math.max(0, 1 - pow(along, 2.25)), 0.82);
}
