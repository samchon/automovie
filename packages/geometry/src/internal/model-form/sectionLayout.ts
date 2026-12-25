import type {
  IAutoMovieModelShapeExtrusion,
  IAutoMovieVector2,
} from "@automovie/interface";

import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { planarRounding } from "../planar-area/planarRounding";
import { offsetOutline } from "../planar-outline/offsetOutline";
import { triangulateRegion } from "../planar-region/triangulateRegion";
import { FormFailure } from "./FormFailure";
import { convexRing } from "./convexRing";
import { outlinePoints } from "./outlinePoints";
import { scaleOutline } from "./scaleOutline";

/**
 * The corners of an outline that changes its size, and the convex faces between them, which
 * hold at every size.
 *
 * The number of edges of an arc is that of the greatest size, `most`. A wall is laid anew at
 * every size, since its thickness stays.
 */
export function sectionLayout(
  { outer, holes, wall }: Pick<IAutoMovieModelShapeExtrusion, "outer" | "holes" | "wall">,
  most: IAutoMovieVector2,
): {
  readonly faces: readonly (readonly number[])[];
  readonly corners: (scale: IAutoMovieVector2) => readonly IAutoMovieVector2[];
} {
  if (!(most.x > 0 && most.y > 0))
    throw new RangeError("An outline needs a size somewhere along its course");
  const ring = (items: typeof outer): IAutoMovieVector2[] =>
    outlinePoints(scaleOutline(items, most)).map(({ x, y }) => ({ x: x / most.x, y: y / most.y }));
  const sized = (points: readonly IAutoMovieVector2[], { x, y }: IAutoMovieVector2) =>
    points.map((p): IAutoMovieVector2 => ({ x: p.x * x, y: p.y * y }));
  if (wall === undefined) {
    const region = triangulateRegion(ring(outer), (holes ?? []).map(ring), "extrusion");
    if (!region.success) throw new FormFailure("model.extrusion", region.errors);
    const { points, rings, triangles } = region.value;
    return {
      faces: rings.length === 1 && convexRing(points, planarRounding(points, "x", "y"))
        ? [points.map((_, i) => i)]
        : Array.from({ length: triangles.length / 3 }, (_, i) => triangles.slice(3 * i, 3 * i + 3)),
      corners: (scale) => sized(points, scale),
    };
  }
  if (holes) throw new RangeError("An extrusion has either a wall or holes");
  if (wall.thickness <= 0) throw new RangeError("A wall needs a positive thickness");
  const open: boolean = wall.open ?? false;
  const run: IAutoMovieVector2[] = ring(outer);
  if (!open && measurePlanarArea(run) < 0) run.reverse();
  const count: number = run.length;
  return {
    faces: Array.from({ length: open ? count - 1 : count }, (_, i) => {
      const next: number = (i + 1) % count;
      return [i, next, count + next, count + i];
    }),
    corners: (scale) => {
      const outside: IAutoMovieVector2[] = sized(run, scale);
      const inside: IAutoMovieVector2[] | null = offsetOutline(outside, wall.thickness, open);
      if (inside === null)
        throw new RangeError(`A wall of ${wall.thickness} m leaves no room within its outline at ${scale.x} times its size`);
      if (inside.length !== count)
        throw new RangeError(`A wall of ${wall.thickness} m is thicker than a corner of its outline is round at ${scale.x} times its size`);
      return [...outside, ...inside];
    },
  };
}
