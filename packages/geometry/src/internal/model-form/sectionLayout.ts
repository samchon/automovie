import type {
  IAutoMovieModelShapeExtrusion,
  IAutoMovieVector2,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { planarRounding } from "../planar-area/planarRounding";
import { offsetOutline } from "../planar-outline/offsetOutline";
import { triangulatePlanarParts } from "../planar-region/triangulatePlanarParts";
import { FormFailure } from "./FormFailure";
import type { ICoursedSections } from "./ICoursedSections";
import { convexRing } from "./convexRing";
import { gridHoles } from "./gridHoles";
import { outlinePoints } from "./outlinePoints";
import { prepareCourseFaces } from "./prepareCourseFaces";
import { rectangularHoles } from "./rectangularHoles";
import { scaleOutline } from "./scaleOutline";

/**
 * The corners of an outline that changes its size, and the convex faces between them, which
 * hold at every size.
 *
 * The number of edges of an arc is that of the greatest size, `most`. A wall is laid anew at
 * every size, since its thickness stays. An outline that crosses itself or a hole is parted
 * by the even-odd rule and told; a wall thicker than its outline at a station fills the
 * section or snaps inner corners to the remaining offset and tells the fault.
 */
export function sectionLayout(
  shape: Pick<IAutoMovieModelShapeExtrusion, "outer" | "holes" | "rectangularHoles" | "holeGrid" | "wall" | "keyedOuter" | "keyedHoles" | "paintZones">,
  most: IAutoMovieVector2,
  tell?: (field: string, reason: string) => void,
): {
  readonly faces: readonly (readonly number[])[];
  readonly bind?: ICoursedSections.Bind;
  readonly corners: (scale: IAutoMovieVector2) => readonly IAutoMovieVector2[];
} {
  if (!(most.x > 0 && most.y > 0))
    throw new RangeError("An outline needs a size somewhere along its course");
  const { outer, holes, wall } = shape;
  const ring = (items: typeof outer): IAutoMovieVector2[] =>
    outlinePoints(scaleOutline(items, most)).map(({ x, y }) => ({
      x: x / most.x,
      y: y / most.y,
    }));
  const sized = (
    points: readonly IAutoMovieVector2[],
    { x, y }: IAutoMovieVector2,
  ) =>
    points.map((p): IAutoMovieVector2 => ({ x: p.x * x, y: p.y * y }));
  const keyed = prepareCourseFaces(shape, ring, tell);
  const run: IAutoMovieVector2[] = keyed?.outer ?? ring(outer);
  if (wall === undefined) {
    const region = triangulatePlanarParts(
      run,
      [
        ...(keyed?.holes ?? (holes ?? []).map(ring)),
        ...rectangularHoles(shape.rectangularHoles ?? []),
        ...(shape.holeGrid ? gridHoles(shape.holeGrid) : []),
      ],
      "extrusion",
    );
    if (!region.success) {
      if (!region.value.length)
        throw new FormFailure("model.extrusion", region.errors);
      const { path, reason } = region.errors[0]!;
      tell?.(path.includes("holes") ? "holes" : "outer", reason);
    }
    if (region.value.length === 1) {
      const { points, rings, triangles, sourceIndices } = region.value[0]!;
      return {
        ...(keyed && region.success && { bind: keyed.bind(sourceIndices) }),
        faces: rings.length === 1 && convexRing(points, planarRounding(points, "x", "y"))
          ? [points.map((_, i) => i)]
          : Array.from({ length: triangles.length / 3 }, (_, i) =>
              triangles.slice(3 * i, 3 * i + 3),
            ),
        corners: (scale) => sized(points, scale),
      };
    }
    const merged: IAutoMovieVector2[] = [];
    const faces: number[][] = [];
    for (const { points, triangles } of region.value) {
      const base: number = merged.length;
      merged.push(...points);
      for (let i: number = 0; i < triangles.length; i += 3)
        faces.push([base + triangles[i]!, base + triangles[i + 1]!, base + triangles[i + 2]!]);
    }
    return {
      faces,
      corners: (scale) => sized(merged, scale),
    };
  }
  if ((keyed?.holes ?? holes)?.length || shape.rectangularHoles?.length || shape.holeGrid)
    tell?.("holes", "An extrusion has either a wall or holes; the holes are ignored");
  if (wall.thickness <= 0)
    throw new RangeError("A wall needs a positive thickness");
  const open: boolean = wall.open ?? false;
  const reverse: boolean = !open && measurePlanarArea(run) < 0;
  if (reverse) run.reverse();
  const count: number = run.length;
  let toldWall: boolean = false;
  return {
    ...(keyed && { bind: keyed.bind(run.map((_, i) => reverse ? count - i - 1 : i)) }),
    faces: Array.from({ length: open ? count - 1 : count }, (_, i) => {
      const next: number = (i + 1) % count;
      return [i, next, count + next, count + i];
    }),
    corners: (scale) => {
      const outside: IAutoMovieVector2[] = sized(run, scale);
      const inside: IAutoMovieVector2[] | null = offsetOutline(
        outside,
        wall.thickness,
        open,
      );
      if (inside === null) {
        if (!toldWall) {
          toldWall = true;
          tell?.(
            "wall",
            `A wall of ${wall.thickness} m leaves no room within its outline at ${scale.x} times its size`,
          );
        }
        return [
          ...outside,
          ...(open ? openInnerFallback(outside, wall.thickness) : closedInnerFallback(outside)),
        ];
      }
      if (inside.length !== count) {
        if (!toldWall) {
          toldWall = true;
          tell?.(
            "wall",
            `A wall of ${wall.thickness} m is thicker than a corner of its outline is round at ${scale.x} times its size`,
          );
        }
        const snapped: IAutoMovieVector2[] = outside.map((point) =>
          nearestPoint(point, inside),
        );
        return [...outside, ...snapped];
      }
      return [...outside, ...inside];
    },
  };
}

/** Collapse inner wall corners of a closed outline to its centroid when the wall fills it solid. */
function closedInnerFallback(
  outside: readonly IAutoMovieVector2[],
): IAutoMovieVector2[] {
  let sx: number = 0;
  let sy: number = 0;
  for (const { x, y } of outside) {
    sx += x;
    sy += y;
  }
  const centre: IAutoMovieVector2 = {
    x: sx / outside.length,
    y: sy / outside.length,
  };
  return outside.map((): IAutoMovieVector2 => centre);
}

/** Offset each corner of an open run along the average left normal of its adjacent edges. */
function openInnerFallback(
  outside: readonly IAutoMovieVector2[],
  thickness: number,
): IAutoMovieVector2[] {
  return outside.map((point, i): IAutoMovieVector2 => {
    let nx: number = 0;
    let ny: number = 0;
    for (const pair of [
      i > 0 ? ([outside[i - 1]!, point] as const) : null,
      i + 1 < outside.length ? ([point, outside[i + 1]!] as const) : null,
    ]) {
      if (pair === null) continue;
      const [a, b] = pair;
      const dx: number = b.x - a.x;
      const dy: number = b.y - a.y;
      const len: number = hypotBinary64(dx, dy);
      if (len > 0) {
        nx += -dy / len;
        ny += dx / len;
      }
    }
    const norm: number = hypotBinary64(nx, ny);
    return norm > 0
      ? { x: point.x + (nx / norm) * thickness, y: point.y + (ny / norm) * thickness }
      : point;
  });
}

function nearestPoint(
  target: IAutoMovieVector2,
  candidates: readonly IAutoMovieVector2[],
): IAutoMovieVector2 {
  let best: IAutoMovieVector2 = candidates[0]!;
  let bestDist2: number = Infinity;
  for (const point of candidates) {
    const dx: number = point.x - target.x;
    const dy: number = point.y - target.y;
    const d2: number = dx * dx + dy * dy;
    if (d2 < bestDist2) {
      bestDist2 = d2;
      best = point;
    }
  }
  return best;
}
