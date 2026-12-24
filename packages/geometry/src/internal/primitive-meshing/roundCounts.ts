import { FILM_REFINEMENT } from "../film-tolerance/FILM_REFINEMENT";
import { roundSegments } from "../model-form/roundSegments";
import { circleSides } from "../primitive-tessellation/circleSides";

/**
 * Sides of a round shape's circles and bands of a sphere from pole to pole.
 *
 * A facet of a sphere leaves it by the bow of its side and of its band, so each
 * takes half of the deviation, and a band turns as far as a side. A shape that
 * states no deviation follows the rule of every other round shape.
 *
 * @todo A shape that states no deviation is cut alike near the camera and far from
 *   it. Missing is the compiler's least distance from a placed shape to the film's
 *   cameras. With it the deviation is the size of a pixel at that distance.
 */
export function roundCounts(shape: {
  readonly type: string;
  readonly radius: number;
  readonly deviation?: number;
}): { sides: number; bands: number } {
  const share: number = shape.type === "sphere" || shape.type === "capsule"
    ? 0.5
    : 1;
  const sides: number = shape.deviation === undefined
    ? roundSegments(shape.radius, 360, { within: share * FILM_REFINEMENT })
    : circleSides(shape.radius, share * shape.deviation);
  return { sides, bands: Math.max(2, Math.ceil(sides / 2)) };
}
