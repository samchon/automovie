import type {
  IAutoMovieOpeningArc,
  IAutoMovieOpeningProfile,
  IAutoMoviePlanarPoint,
} from "@automovie/interface";

import { DRAWING_ARC_STEP } from "./DRAWING_ARC_STEP";
import { openingArc } from "./openingArc";

export function openingOutlinePoints(
  profile: IAutoMovieOpeningProfile,
): IAutoMoviePlanarPoint[] {
  const points: IAutoMoviePlanarPoint[] = [];
  for (let index: number = 0; index < profile.outline.length; ++index) {
    const from: IAutoMoviePlanarPoint = profile.outline[index]!;
    const to: IAutoMoviePlanarPoint =
      profile.outline[(index + 1) % profile.outline.length]!;
    points.push(from);
    const arc: IAutoMovieOpeningArc | null = openingArc(
      from,
      to,
      profile.bulges?.[index] ?? 0,
    );
    if (arc === null) continue;
    const steps: number = Math.max(
      1,
      Math.ceil(Math.abs(arc.sweep) / DRAWING_ARC_STEP),
    );
    for (let step: number = 1; step < steps; ++step) {
      const angle: number = arc.start + (arc.sweep * step) / steps;
      points.push({
        x: arc.center.x + arc.radius * Math.cos(angle),
        y: arc.center.y + arc.radius * Math.sin(angle),
      });
    }
  }
  return points;
}
