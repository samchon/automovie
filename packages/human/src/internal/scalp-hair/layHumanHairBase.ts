import { AutoMovieGeometrySolidVector as Vector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import { HUMAN_HAIR_BASE } from "./HUMAN_HAIR_BASE";
import { clearHumanHairStep } from "./clearHumanHairStep";

/**
 * Lay one guide of the flat layer along the skin.
 *
 * @param cranium Head the guide stays outside.
 * @param position Root on the skin, figure metres.
 * @param normal Unit outward skin normal at the root.
 * @param direction Unit direction along the skin at the root.
 * @param length Length of the guide, metres.
 * @returns Points from root to tip, three numbers each.
 */
export function layHumanHairBase(
  cranium: IHumanHairCranium,
  position: AutoMovieVector3Tuple,
  normal: AutoMovieVector3Tuple,
  direction: AutoMovieVector3Tuple,
  length: number,
): number[] {
  const { gap, steps }: typeof HUMAN_HAIR_BASE = HUMAN_HAIR_BASE;
  const step: number = length / steps;
  const points: number[] = [...position];
  let last: AutoMovieVector3Tuple = position;
  let heading: AutoMovieVector3Tuple = direction;
  for (let k: number = 1; k <= steps; ++k) {
    const ahead: AutoMovieVector3Tuple = Vector.combine([[1, last], [step, heading]]);
    // Draw a point that leaves the convex skin back to its gap.
    const ray: AutoMovieVector3Tuple = Vector.sub(ahead, cranium.centre);
    const away: number = Math.hypot(...ray);
    const skin: number | null = away > 0
      ? cranium.radius([ray[0] / away, ray[1] / away, ray[2] / away])
      : null;
    const drawn: AutoMovieVector3Tuple = skin === null
      ? ahead
      : Vector.combine([[1, cranium.centre], [(skin + gap) / away, ray]]);
    const along: AutoMovieVector3Tuple =
      Vector.unit(Vector.sub(drawn, last)) ?? heading;
    const aim: AutoMovieVector3Tuple = Vector.combine([[1, last], [step, along]]);
    let next: AutoMovieVector3Tuple =
      clearHumanHairStep(cranium, last, aim, step, gap, gap, heading);
    // Beside a sharp turn of the skin the first step can enter the root's own
    // facet and leave through the next one, which no entry test reports.
    if (k === 1 && Vector.dot(Vector.sub(next, last), normal) <= 0)
      next = clearHumanHairStep(cranium, last, aim, step, gap, gap, normal);
    heading = Vector.unit(Vector.sub(next, last)) ?? heading;
    points.push(...next);
    last = next;
  }
  return points;
}
