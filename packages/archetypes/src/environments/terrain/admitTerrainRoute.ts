import {
  AutoMovieEngineGeometry,
  AutoMovieEngineMath,
  AutoMovieEnginePlanarArea,
  AutoMovieEngineSpace,
} from "@automovie/engine";
import type {
  AutoMovieRingPlacement,
  IAutoMovieFootprint,
  IAutoMovieFootprintRing,
  IAutoMovieHeightRule,
  IAutoMoviePlanarPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { prepareTerrainGrades } from "./prepareTerrainGrades";

/*
 * Check a named route against the accepted support surface.
 * Parameter path: Resolved world-metre waypoints, fixed heights and optional slope
 * limit.
 * Parameter footprint: Closed rectangular parcel with its excluded hole rings.
 * Parameter rule: World height authority retained for staging and rendering.
 * If the prescribed width misses support, a waypoint misses its fixed
 * height or the slope is infeasible.
 */
export function admitTerrainRoute(
  path: IPath,
  footprint: IAutoMovieFootprint,
  rule: IAutoMovieHeightRule,
): void {
  const obstructions: IAutoMovieVector3[][] = footprint.holes.flatMap(
    (outer: IAutoMovieFootprintRing): IAutoMovieVector3[][] =>
      AutoMovieEngineSpace.footprintConvexPieces({ outer, holes: [] }),
  );
  const contains: (x: number, z: number) => boolean =
    AutoMovieEngineSpace.prepareFootprintContains(footprint);
  const height: (x: number, z: number) => number =
    AutoMovieEngineSpace.prepareSurfaceHeightAt({ height: rule });
  const outerRim: (point: IAutoMovieVector3) => number =
    prepareDistanceToRim(footprint.outer);
  const holeRims: ((point: IAutoMovieVector3) => number)[] =
    footprint.holes.map(prepareDistanceToRim);
  const outerPlacement: (x: number, z: number) => AutoMovieRingPlacement =
    AutoMovieEngineSpace.prepareFootprintRingPlacement(footprint.outer);
  for (const [index, point] of path.points.entries()) {
    if (!contains(point.x, point.z))
      throw new Error(
        `Terrain path "${path.id}" waypoint ${index} is outside parcel land.`,
      );
    const value: number = height(point.x, point.z);
    if (
      path.fixed[index] &&
      Math.abs(value - point.y) >
        8 * Number.EPSILON * Math.max(1, Math.abs(point.y))
    )
      throw new Error(
        `Terrain path "${path.id}" waypoint ${index} needs height ${point.y} m but its shared ground is ${value} m.`,
      );
    if (index > 0 && index + 1 < path.points.length) {
      if (
        outerRim(point) < path.radius ||
        holeRims.some(
          (rim: (point: IAutoMovieVector3) => number): boolean =>
            rim(point) < path.radius,
        )
      )
        throw new Error(
          `Terrain path "${path.id}" turn ${index} cannot fit its ${path.radius * 2} m width on parcel land.`,
        );
    }
  }
  for (const [index, segment] of path.segments.entries()) {
    if (!stripFits(segment, path.radius, outerPlacement, obstructions))
      throw new Error(
        `Terrain path "${path.id}" segment ${index} cannot fit its ${path.radius * 2} m width on parcel land.`,
      );
    if (path.maxSlope !== undefined) {
      const grade: number = routeGrade(segment, rule, height);
      if (grade - path.maxSlope > 32 * Number.EPSILON * Math.max(1, grade))
        throw new Error(
          `Terrain path "${path.id}" segment ${index} grades to ${grade}, above its limit ${path.maxSlope}.`,
        );
    }
  }
}

/*
 * A named path with world-metre waypoints and applicable grade limits.
 */
type IPath = ReturnType<typeof prepareTerrainGrades>["paths"][number];

/*
 * A butt-ended strip can meet a rim at a door or parcel boundary.
 */
function stripFits(
  segment: IPath["segments"][number],
  radius: number,
  placement: (x: number, z: number) => AutoMovieRingPlacement,
  obstructions: readonly IAutoMovieVector3[][],
): boolean {
  const { from, to, length }: IPath["segments"][number] = segment;
  const alongX: number = (to.x - from.x) / length;
  const alongZ: number = (to.z - from.z) / length;
  const acrossX: number = -alongZ;
  const acrossZ: number = alongX;
  for (const end of [from, to])
    for (const side of [-radius, radius])
      if (
        placement(end.x + acrossX * side, end.z + acrossZ * side) === "outside"
      )
        return false;

  const strip: readonly (readonly [number, number])[] = [
    [0, -radius],
    [length, -radius],
    [length, radius],
    [0, radius],
  ];
  // Local metre coordinates avoid area cancellation at a translated parcel.
  for (const obstruction of obstructions) {
    const local: [number, number][] = obstruction.map(
      (vertex: IAutoMovieVector3): [number, number] => {
        const x: number = vertex.x - from.x;
        const z: number = vertex.z - from.z;
        return [x * alongX + z * alongZ, x * acrossX + z * acrossZ];
      },
    );
    const intersection: [number, number][] =
      AutoMovieEngineGeometry.intersectConvexPolygons(local, strip);
    const area: number = Math.abs(
      AutoMovieEnginePlanarArea.measure(
        intersection.map(
          ([x, y]: [number, number]): IAutoMoviePlanarPoint => ({ x, y }),
        ),
      ),
    );
    // Each shoelace term is bounded by length times radius in the clipped frame.
    if (area > Number.EPSILON * intersection.length * length * radius)
      return false;
  }
  return true;
}

/*
 * Radius of the largest clearance disk before meeting this closed ring's rim.
 */
function prepareDistanceToRim(
  ring: IAutoMovieFootprintRing,
): (point: IAutoMovieVector3) => number {
  const edges: ((point: IAutoMovieVector3) => IAutoMovieVector3)[] =
    ring.points.map(
      (
        start: IAutoMovieVector3,
        edge: number,
      ): ((point: IAutoMovieVector3) => IAutoMovieVector3) =>
        AutoMovieEngineMath.prepareClosestPointOnSegmentXZ(
          start,
          ring.points[(edge + 1) % ring.points.length]!,
        ),
    );
  return (point: IAutoMovieVector3): number => {
    let distance: number = Infinity;
    for (const closestTo of edges) {
      const closest: IAutoMovieVector3 = closestTo(point);
      distance = Math.min(
        distance,
        Math.hypot(point.x - closest.x, point.z - closest.z),
      );
    }
    return distance;
  };
}

/*
 * Bound centerline slope by evaluating the derivative of each crossed cell's
 * quadratic.
 */
function routeGrade(
  segment: IPath["segments"][number],
  rule: IAutoMovieHeightRule,
  height: (x: number, z: number) => number,
): number {
  const { from, to, length }: IPath["segments"][number] = segment;
  const dx: number = to.x - from.x;
  const dz: number = to.z - from.z;
  const cuts: number[] = [0, 1];
  if (rule.kind === "heightfield") {
    addAxisCuts(cuts, from.x, to.x, rule.originX, rule.spacingX);
    addAxisCuts(cuts, from.z, to.z, rule.originZ, rule.spacingZ);
  }
  const times: number[] = [...cuts].sort(
    (a: number, b: number): number => a - b,
  );
  function evaluate(t: number): number {
    return height(from.x + dx * t, from.z + dz * t);
  }
  let max: number = 0;
  for (let index: number = 0; index + 1 < times.length; index += 1) {
    const start: number = times[index]!;
    const end: number = times[index + 1]!;
    const low: number = evaluate(start);
    const middle: number = evaluate((start + end) / 2);
    const high: number = evaluate(end);
    const run: number = length * (end - start);
    const near: number = 4 * (middle - low) - (high - low);
    const far: number = 4 * (high - middle) - (high - low);
    max = Math.max(max, Math.abs(near / run), Math.abs(far / run));
  }
  return max;
}

/*
 * Insert only lattice boundaries strictly between the two axis coordinates.
 */
function addAxisCuts(
  cuts: number[],
  from: number,
  to: number,
  origin: number,
  spacing: number,
): void {
  const lower: number = Math.min(from, to);
  const upper: number = Math.max(from, to);
  for (
    let index: number = Math.floor((lower - origin) / spacing) + 1;
    index < Math.ceil((upper - origin) / spacing);
    index += 1
  ) {
    const t: number = (origin + index * spacing - from) / (to - from);
    if (0 < t && t < 1 && !cuts.includes(t)) cuts.push(t);
  }
}
