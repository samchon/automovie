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

  let found: INearestPlace | null = null;
  const fromWanted = ({ x, z }: IPlanePoint): number => {
    const [dx, dz] = [wanted.x - x, wanted.z - z];
    return Math.sqrt(dx * dx + dz * dz);
  };
  // Equal distances keep the first allowed place, just as a stable distance sort would.
  const add = (place: IPlanePoint, one: IBroken, other?: IBroken): void => {
    const moved: number = fromWanted(place);
    if ((found !== null && moved >= found.moved) || !isAllowed(place)) return;
    const by = other !== undefined && other.excess > one.excess
      ? other.by
      : one.by;
    found = { x: place.x, z: place.z, moved, by };
  };
  const limits: readonly IBroken[] = shapes.map((shape) => ({
    by: shape.by,
    excess: excessOver(shape, wanted),
  }));
  shapes.forEach((shape, index) => {
    const { type, x, z, size } = shape;
    const own: IBroken = limits[index]!;
    if (type === "edge")
      add({ x: wanted.x - own.excess * x, z: wanted.z - own.excess * z }, own);
    else if (size >= 0) {
      const distance: number = fromWanted(shape);
      const toward: IPlanePoint = distance === 0 ? aside : { x: (wanted.x - x) / distance, z: (wanted.z - z) / distance };
      add({ x: x + size * toward.x, z: z + size * toward.z }, own);
    }
    for (let before = 0; before < index; ++before)
      for (const place of meetShapes(shapes[before]!, shape, slack))
        add(place, limits[before]!, own);
  });
  const depths: IBroken[] = [];
  taken.forEach((area, index) => {
    const excesses = area.map((edge) => excessOver(edge, wanted));
    const own: IBroken = { by: area[0]!.by, excess: -excesses.reduce((a, b) => Math.max(a, b), -Infinity) };
    depths.push(own);
    area.forEach((edge, at) => {
      const excess: number = excesses[at]!;
      add({ x: wanted.x - excess * edge.x, z: wanted.z - excess * edge.z }, own);
      for (const [i, shape] of shapes.entries())
        for (const place of meetShapes(shape, edge, slack))
          add(place, limits[i]!, own);
      for (let before = 0; before < index; ++before)
        for (const line of taken[before]!)
          for (const place of meetShapes(line, edge, slack))
            add(place, depths[before]!, own);
    });
  });
  return found;
}

/** Roundings of a double that a place may be off, as a share of the greatest length. */
const ROUNDING = 1e-12;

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
