import type { IAutoMovieOpeningArc, IAutoMovieOpeningProfile } from "@automovie/interface";

import { measureDoubledPlanarArea } from "../planar-area/measureDoubledPlanarArea";
import { openingArc } from "./openingArc";
import { roundDrawingScalar } from "../drawing-rounding/roundDrawingScalar";

export function openingArea(profile: IAutoMovieOpeningProfile): number {
  let doubled: number = measureDoubledPlanarArea(
    profile.outline,
  );
  for (let index: number = 0; index < profile.outline.length; ++index) {
    const arc: IAutoMovieOpeningArc | null = openingArc(
      profile.outline[index]!,
      profile.outline[(index + 1) % profile.outline.length]!,
      profile.bulges?.[index] ?? 0,
    );
    if (arc === null) continue;
    doubled += arc.radius * arc.radius * (arc.sweep - Math.sin(arc.sweep));
  }
  return roundDrawingScalar(Math.abs(doubled) / 2);
}
