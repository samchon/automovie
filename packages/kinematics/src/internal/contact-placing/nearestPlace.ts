import type { INearestPlace } from "./INearestPlace";
import type { IPlaceShape } from "./IPlaceShape";
import type { IPlanePoint } from "./IPlanePoint";
import { excessOver } from "./excessOver";
import { meetShapes } from "./meetShapes";

/** Roundings of a double that a place may be off, as a share of the greatest length. */
const ROUNDING = 1e-12;

/** A place that may be the answer, with the limits on whose border it lies. */
interface ICandidate extends IPlanePoint {
  readonly moved: number;
  readonly on: readonly IPlaceShape[];
}

/**
 * Find the allowed place that is nearest to a wanted one, or `null` when none is allowed.
 *
 * The border of the allowed region is made of lines and circles. A nearest place is
 * therefore the wanted one, the nearest point of one of them or a meeting of two, so the
 * list is complete and nothing is searched. Among equally near places the order of the shapes
 * decides.
 *
 * @param aside Unit direction to a circle for a wanted place at its centre, where every
 *   direction is equally near.
 */
export function nearestPlace(wanted: IPlanePoint, shapes: readonly IPlaceShape[], aside: IPlanePoint): INearestPlace | null {
  const slack: number = ROUNDING * shapes.reduce(
    (most, { x, z, size }) => Math.max(most, Math.abs(x), Math.abs(z), Math.abs(size)),
    Math.max(Math.abs(wanted.x), Math.abs(wanted.z)),
  );
  const candidates: ICandidate[] = [{ x: wanted.x, z: wanted.z, moved: 0, on: [] }];
  const add = ({ x, z }: IPlanePoint, on: readonly IPlaceShape[]): void => {
    candidates.push({ x, z, moved: Math.sqrt((x - wanted.x) ** 2 + (z - wanted.z) ** 2), on });
  };
  shapes.forEach((shape, index) => {
    const { type, x, z, size } = shape;
    if (type === "edge") {
      const excess: number = excessOver(shape, wanted);
      add({ x: wanted.x - excess * x, z: wanted.z - excess * z }, [shape]);
    } else if (size >= 0) {
      const distance: number = Math.sqrt((wanted.x - x) ** 2 + (wanted.z - z) ** 2);
      const toward: IPlanePoint = distance === 0 ? aside : { x: (wanted.x - x) / distance, z: (wanted.z - z) / distance };
      add({ x: x + size * toward.x, z: z + size * toward.z }, [shape]);
    }
    for (const other of shapes.slice(0, index))
      for (const place of meetShapes(other, shape, slack)) add(place, [other, shape]);
  });
  const found: ICandidate | undefined = candidates
    .sort((a, b) => a.moved - b.moved)
    .find((place) => shapes.every((shape) => excessOver(shape, place) <= slack));
  if (!found) return null;
  const broken: IPlaceShape | null = found.on.reduce<IPlaceShape | null>(
    (most, shape) => (most && excessOver(most, wanted) >= excessOver(shape, wanted) ? most : shape), null,
  );
  return { x: found.x, z: found.z, moved: found.moved, by: broken?.by ?? null };
}
