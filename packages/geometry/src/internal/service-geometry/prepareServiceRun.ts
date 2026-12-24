import type {
  IAutoMoviePropBox,
  IAutoMovieServiceSegment,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareVertices } from "../convex-hull/planarHull/prepareVertices";
import { canonicalRegion } from "../planar-region/canonicalRegion";
import { trianglesOf } from "../planar-region/trianglesOf";
import type { ISurfaceGapBody } from "../surface-gap/ISurfaceGapBody";
import { prepareSurfaceGap } from "../surface-gap/prepareSurfaceGap";
import type { IServiceRing } from "./IServiceRing";
import type { IServiceRun } from "./IServiceRun";
import { serviceRings } from "./serviceRings";

/** Prepare the solids of a run once for every other thing it is compared with. */
export function prepareServiceRun(
  segment: IAutoMovieServiceSegment, boxes: readonly IAutoMoviePropBox[], ends: IServiceRun["ends"],
): IServiceRun {
  const { route } = segment;
  const spans: ISurfaceGapBody[] = [];
  let joints: ISurfaceGapBody[];
  let places: readonly IAutoMovieVector3[] = route;
  if ("radius" in segment) {
    for (let i: number = 0; i + 1 < route.length; ++i)
      spans.push(solid([[route[i]!, route[i + 1]!]], segment.radius));
    joints = route.map((point) => solid([[point]], segment.radius));
  } else {
    const { outline, up } = segment.profile;
    const rings: IServiceRing[] = serviceRings(route, outline, up);
    const parts: readonly (readonly number[])[] = convexParts(outline);
    for (let i: number = 0; i + 1 < rings.length; ++i)
      spans.push(solid(parts.map((part) => [...pick(rings[i]!, part), ...pick(rings[i + 1]!, part)]), 0));
    joints =
      rings.map((ring) => solid(parts.map((part) => pick(ring, part)), 0));
    places = rings.map(({ frame }) => frame.origin);
  }
  return {
    route,
    spans,
    joints,
    places: places.map((point) => solid([[point]], 0)),
    boxes,
    ends,
  };

  function solid(
    parts: readonly (readonly IAutoMovieVector3[])[],
    radius: number,
  ): ISurfaceGapBody {
    return prepareSurfaceGap({
      kind: "points",
      parts,
      radius,
      disc: null,
    }).value!;
  }

  function pick(
    { points }: IServiceRing,
    part: readonly number[],
  ): IAutoMovieVector3[] {
    return part.map((index) => points[index]!);
  }
}

/** Corners of the convex parts of an outline. One that crosses itself is taken as its hull. */
function convexParts(outline: readonly IAutoMovieVector2[]): number[][] {
  const hull: number[] = prepareVertices("x", "y")(outline.map((
    { x, y },
    index,
  ) => ({ x, y, index }))).map(
    ({ index }) => index,
  );
  const region = canonicalRegion(outline, [], "service profile");
  if (!region.success || hull.length === outline.length) return [hull];
  const { points, rings, sourceIndices } = region.value;
  const triangles: number[] | null = trianglesOf(points, rings);
  if (!triangles) return [hull];
  const corners: number[] = triangles.map((corner) => sourceIndices[corner]!);
  return Array.from({ length: corners.length / 3 }, (_, i) =>
    corners.slice(3 * i, 3 * i + 3),
  );
}
