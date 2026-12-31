import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";

/**
 * Move the nearest generator onto a ridge or the floor of a cut. Taper
 * its angular displacement across the neighbouring section. A support
 * at least twice the displacement keeps the new angular rate above
 * one half, preserving the cyclic order through the zero bearing.
 */
export function focusHumanRelief(
  mark: NonNullable<IHumanSkinSketch["relief"]>, count: number, angle: (index: number) => number,
): (turn: number) => number {
  let shift: number = Infinity;
  for (let k: number = 0; k < count; ++k) {
    const delta: number = AutoMovieGeometryMath.shortestDegrees(mark.bearing - angle(k));
    if (Math.abs(delta) < Math.abs(shift)) shift = delta;
  }
  const span: number = Math.max(mark.width, 2 * Math.abs(shift));
  return (turn: number): number => {
    const d: number = Math.abs(AutoMovieGeometryMath.shortestDegrees(turn - mark.bearing + shift));
    return (turn + shift * Math.max(0, 1 - d / span) + 360) % 360;
  };
}
