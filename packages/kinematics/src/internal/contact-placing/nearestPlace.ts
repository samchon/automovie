import type { INearestPlace } from "./INearestPlace";
import type { IPlaceShape } from "./IPlaceShape";
import type { IPlanePoint } from "./IPlanePoint";
import { excessOver } from "./excessOver";
import { meetShapes } from "./meetShapes";

/**
 * Find the allowed place that is nearest to a wanted one, or `null` when none is allowed.
 *
 * The border of the allowed region is made of lines and circles. A nearest place is
 * therefore the wanted one, the nearest point of one of them or a meeting of two, so the
 * list is complete and nothing is searched. Two lines of one taken area never make it by their
 * meeting: from its corner, one of both leads nearer. Among equally near places the order of the
 * shapes decides.
 *
 * @param aside Unit direction to a circle for a wanted place at its centre, where every
 *   direction is equally near.
 * @param taken Convex areas in which no place lies, each by the lines around it.
 *
 * @reference [M. de Berg, O. Cheong, M. van Kreveld and M. Overmars, Computational Geometry: Algorithms and Applications (Springer, 2008), Ch. 2 & 4](https://doi.org/10.1007/978-3-540-77974-2): nearest feasible point in a planar line-and-circle arrangement lies at the query point, an orthogonal foot onto a boundary curve, or a pairwise boundary intersection.
 */
export function nearestPlace(
  wanted: IPlanePoint, shapes: readonly IPlaceShape[], aside: IPlanePoint, taken: readonly (readonly IPlaceShape[])[] = [],
): INearestPlace | null {
  const slack: number = ROUNDING * [...shapes, ...taken.flat()].reduce(
    (most, { x, z, size }) => Math.max(most, Math.abs(x), Math.abs(z), Math.abs(size)),
    Math.max(Math.abs(wanted.x), Math.abs(wanted.z)),
  );
  const isAllowed = (place: IPlanePoint): boolean =>
    shapes.every((shape) => excessOver(shape, place) <= slack) &&
    taken.every((area) => farthest(area, place) >= -slack);
  // Nothing is nearer than the wanted place itself, so the others are listed only without it.
  if (isAllowed(wanted))
    return { x: wanted.x, z: wanted.z, moved: 0, by: null };

  const candidates: ICandidate[] = [];
  const fromWanted = ({ x, z }: IPlanePoint): number => {
    const [dx, dz] = [wanted.x - x, wanted.z - z];
    return Math.sqrt(dx * dx + dz * dz);
  };
  const add = ({ x, z }: IPlanePoint, on: readonly IBroken[]): void => {
    candidates.push({ x, z, moved: fromWanted({ x, z }), on });
  };
  const broken = (shape: IPlaceShape): IBroken => ({
    by: shape.by,
    excess: excessOver(shape, wanted),
  });
  shapes.forEach((shape, index) => {
    const { type, x, z, size } = shape;
    if (type === "edge") {
      const excess: number = excessOver(shape, wanted);
      add({ x: wanted.x - excess * x, z: wanted.z - excess * z }, [broken(shape)]);
    } else if (size >= 0) {
      const distance: number = fromWanted(shape);
      const toward: IPlanePoint = distance === 0 ? aside : { x: (wanted.x - x) / distance, z: (wanted.z - z) / distance };
      add({ x: x + size * toward.x, z: z + size * toward.z }, [broken(shape)]);
    }
    for (const other of shapes.slice(0, index))
      for (const place of meetShapes(other, shape, slack))
        add(place, [broken(other), broken(shape)]);
  });
  const depths: readonly IBroken[] = taken.map((area) => ({
    by: area[0]!.by,
    excess: -farthest(area, wanted),
  }));
  taken.forEach((area, index) => {
    const own: IBroken = depths[index]!;
    for (const edge of area) {
      const excess: number = excessOver(edge, wanted);
      add({ x: wanted.x - excess * edge.x, z: wanted.z - excess * edge.z }, [
        own,
      ]);
      for (const shape of shapes)
        for (
        const place of
        meetShapes(shape, edge, slack)
      )
        add(place, [broken(shape), own]);
      taken.slice(0, index).forEach((other, before) => {
        for (const line of other)
          for (
          const place of
          meetShapes(line, edge, slack)
        )
          add(place, [depths[before]!, own]);
      });
    }
  });
  const found: ICandidate | undefined = candidates
    .sort((a, b) => a.moved - b.moved)
    .find(isAllowed);
  if (!found) return null;
  const most: IBroken | null = found.on.reduce<IBroken | null>(
    (best, one) => (best && best.excess >= one.excess ? best : one),
    null,
  );
  return { x: found.x, z: found.z, moved: found.moved, by: most?.by ?? null };
}

/** Roundings of a double that a place may be off, as a share of the greatest length. */
const ROUNDING = 1e-12;

/** A place that may be the answer, with the limits on whose border it lies. */
interface ICandidate extends IPlanePoint {
  readonly moved: number;
  readonly on: readonly IBroken[];
}

/** One limit on whose border a place lies. */
interface IBroken {
  readonly by: IPlaceShape["by"];

  /** Metres by which the wanted place breaks it. */
  readonly excess: number;
}

/** Metres by which a place lies outside of a convex area, negative inside. */
function farthest(area: readonly IPlaceShape[], place: IPlanePoint): number {
  return area.reduce(
    (most, edge) => Math.max(most, excessOver(edge, place)),
    Number.NEGATIVE_INFINITY,
  );
}
