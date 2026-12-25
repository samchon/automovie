import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieRigSite,
  IAutoMovieRigSolid,
  IAutoMovieRigSurfacePatch,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Square metres over which the surface of a site lies on what it has gone into, seen along its normal.
 *
 * A patch is flat and bears with all of itself at any depth. Of a round body it is the width of the part below
 * the plane over the length that lies there, and of one with corners the outline of what lies below it. The ground
 * bears without an end.
 *
 * @param solid The solid whose surface it is, or `null` for a site that names none.
 * @param depth Metres between the outermost place of the surface and the plane.
 * @returns `null` for a point or a sharp edge, which has no area at any depth.
 */
export function touchedArea(
  { surface, on }: Pick<IAutoMovieRigSite, "surface" | "on">,
  solid: IAutoMovieRigSolid | null,
  depth: number,
): number | null {
  if (surface.type === "patch") return areaOf(surface.outline);
  if (surface.type === "line")
    return surface.radius > 0
      ? roundArea(surface.points, surface.closed, surface.radius, depth)
      : null;
  if (surface.type === "point" || solid === null || on.type !== "link") return null;
  if (solid.kind === "terrain") return Infinity;
  const { inverse, prepareCompose } = AutoMovieGeometryRigidTransform;
  const place: IAutoMovieRigidTransform = prepareCompose(inverse(on.frame))(solid.transform);
  const seen = (point: IAutoMovieVector3): IAutoMovieVector3 =>
    prepareCompose(place)({ position: point, rotation: { x: 0, y: 0, z: 0, w: 1 } }).position;
  switch (solid.kind) {
    case "sphere":
      return roundArea([place.position], false, solid.radius, depth);
    case "capsule":
      return roundArea([-1, 1].map((side) => seen({ x: 0, y: side * solid.halfLength, z: 0 })), false, solid.radius, depth);
    case "box": {
      const { x, y, z } = solid.halfExtents;
      return sectionArea([-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [-1, 1].map((c) => seen({ x: a * x, y: b * y, z: c * z })))), null, depth);
    }
    case "cylinder":
      return sectionArea(
        Array.from({ length: 2 * RIM }, (_, index) => {
          const angle: number = (2 * Math.PI * (index >> 1)) / RIM;
          return seen({ x: solid.radius * AutoMovieGeometryMath.cos(angle), y: (index % 2 === 0 ? -1 : 1) * solid.halfLength, z: solid.radius * AutoMovieGeometryMath.sin(angle) });
        }),
        null,
        depth,
      );
    case "hull":
      return sectionArea(solid.points.map(seen), null, depth);
    case "mesh":
      return sectionArea(
        Array.from({ length: solid.positions.length / 3 }, (_, index) =>
          seen({ x: solid.positions[3 * index]!, y: solid.positions[3 * index + 1]!, z: solid.positions[3 * index + 2]! }),
        ),
        solid.indices,
        depth,
      );
  }
}

/** Corners around the end of a cylinder. The outline misses its area by 0.6 per cent. */
const RIM: number = 32;

/** What a line of the radius shows below the plane: its width there along all of its length that lies there. */
function roundArea(
  points: readonly IAutoMovieVector3[],
  closed: boolean,
  radius: number,
  depth: number,
): number {
  const top: number = Math.max(...points.map(({ y }) => y));
  const under: number = Math.min(Math.max(depth, 0), radius);
  const width: number = 2 * Math.sqrt(under * (2 * radius - under));
  let length: number = 0;
  for (const [index, from] of points.entries()) {
    const to: IAutoMovieVector3 | undefined = points[index + 1] ?? (closed ? points[0] : undefined);
    if (to === undefined) continue;
    const [high, low]: readonly [number, number] = [top - Math.max(from.y, to.y), top - Math.min(from.y, to.y)];
    const share: number = low <= depth ? 1 : high >= depth ? 0 : (depth - high) / (low - high);
    length += share * AutoMovieGeometryMath.hypot(to.x - from.x, to.z - from.z);
  }
  return length * width + (closed ? 0 : (Math.PI * width ** 2) / 4);
}

/**
 * The outline of what a body with corners has below the plane.
 *
 * @param triangles Its surface, or `null` for a convex body, of which any two corners are joined.
 */
function sectionArea(
  points: readonly IAutoMovieVector3[],
  triangles: Uint32Array | null,
  depth: number,
): number {
  const plane: number = points.reduce((most, { y }) => Math.max(most, y), -Infinity) - depth;
  const under: IAutoMovieVector3[] = points.filter(({ y }) => y >= plane);
  const cross = (a: IAutoMovieVector3, b: IAutoMovieVector3): void => {
    if (a.y >= plane !== b.y >= plane)
      under.push(AutoMovieGeometryVector3.addScaled(a, AutoMovieGeometryVector3.subtract(b, a), (plane - a.y) / (b.y - a.y)));
  };
  if (triangles === null)
    points.forEach((a, index) => points.slice(index + 1).forEach((b) => cross(a, b)));
  else
    for (let at: number = 0; at < triangles.length; at += 3)
      for (let side: number = 0; side < 3; ++side)
        cross(points[triangles[at + side]!]!, points[triangles[at + ((side + 1) % 3)]!]!);
  return under.length < 3 ? 0 : areaOf(AutoMovieGeometryMath.prepareConvexHull2D()(under));
}

/** Square metres in an outline that does not cross itself. */
function areaOf(outline: readonly IAutoMovieRigSurfacePatch.ICorner[]): number {
  return Math.abs(
    outline.reduce((sum, { x, z }, index) => {
      const next = outline[(index + 1) % outline.length]!;
      return sum + (x * next.z - next.x * z) / 2;
    }, 0),
  );
}
