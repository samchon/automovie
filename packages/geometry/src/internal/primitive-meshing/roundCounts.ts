import { circleSides } from "../primitive-tessellation/circleSides";

/**
 * Sides of a round shape's circles and bands of a sphere from pole to pole.
 *
 * A facet of a sphere leaves it by the bow of its side and of its band, so each
 * takes half of the deviation, and a band turns as far as a side.
 *
 * @todo Without a stated deviation the counts are those of a picture of unknown
 *   size, whatever the radius. Missing is the compiler's least distance from a
 *   placed shape to the film's cameras. With it the deviation is the size of a
 *   pixel at that distance, and the second line goes.
 */
export function roundCounts(shape: {
  readonly type: string;
  readonly radius: number;
  readonly deviation?: number;
}): { sides: number; bands: number } {
  if (shape.deviation === undefined) return { sides: 16, bands: 12 };
  const ball: boolean = shape.type === "sphere" || shape.type === "capsule";
  const sides: number = circleSides(
    shape.radius,
    ball ? shape.deviation / 2 : shape.deviation,
  );
  return { sides, bands: Math.max(2, Math.ceil(sides / 2)) };
}
