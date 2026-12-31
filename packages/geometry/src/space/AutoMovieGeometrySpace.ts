import {
  IAutoMovieSurface,
  IAutoMovieVector3,
  type AutoMovieRingPlacement,
  type IAutoMovieFootprint,
  type IAutoMovieFootprintInteriorPoint,
  type IAutoMovieFootprintRing,
  type IAutoMovieGroundQueryPoint,
  type IAutoMovieHeightRule,
  type IAutoMovieHeightSurface,
  type IAutoMoviePreparedSpace,
  type IAutoMoviePreparedSurface,
  type IAutoMovieSpace,
} from "@automovie/interface";

import { roundDyadicQuotient } from "../internal/binary64/binary64Operations/roundDyadicQuotient";
import { orient2d } from "../internal/binary64/orient2d";
import { canonicalRegion } from "../internal/planar-region/canonicalRegion";
import { trianglesOf } from "../internal/planar-region/trianglesOf";
import { joinConvexPieces } from "../internal/planar-triangulation/joinConvexPieces";
import type { IPlanEntry } from "../internal/space-footprint/IPlanEntry";
import { footprintAreaUnits } from "../internal/space-footprint/footprintAreaUnits";
import { footprintDoubleArea } from "../internal/space-footprint/footprintDoubleArea";
import * as footprintRingModule from "../internal/space-footprint/footprintRing";
import { planEntry } from "../internal/space-footprint/planEntry";
import { preparePlanRing } from "../internal/space-footprint/preparePlanRing";
import { preparePlanSearch } from "../internal/space-footprint/preparePlanSearch";
import { prepareGroundUnder } from "../internal/surface-ground/prepareGroundUnder";
import { prepareSurfaceGround } from "../internal/surface-ground/prepareSurfaceGround";
import { prepareSurfaceGroundSample } from "../internal/surface-ground/prepareSurfaceGroundSample";
import * as slopeBetweenModule from "../internal/surface-ground/slopeBetween";
import { mean } from "../internal/vectors/vector3/mean";

/** Canonical operations over authored space footprints. */
export namespace AutoMovieGeometrySpace {
  /**
   * Plan area in square metres, with hole areas subtracted. It misses by less
   * than one part in 1024, at any distance from the origin.
   */
  export function footprintArea(footprint: IAutoMovieFootprint): number {
    const outer: number = Math.abs(footprint.outer.doubleArea);
    let area: number = outer / 2;
    let total: number = outer;
    for (const { doubleArea } of footprint.holes) {
      const hole: number = Math.abs(doubleArea);
      area -= hole / 2;
      total += hole;
    }
    // Each ring misses by at most 2^-20 of itself, so a net area above 2^-10
    // of the total misses by less than one part in 1024. A smaller one is
    // summed exactly, and so is one whose doubled rings overflow.
    if (total < Infinity && (footprint.holes.length === 0 ||
        1024 * Math.abs(area) > total))
      return area;
    function units(ring: IAutoMovieFootprintRing): bigint {
      const signed: bigint = footprintAreaUnits(ring.plan, "y");
      return signed < 0n ? -signed : signed;
    }
    let net: bigint = units(footprint.outer);
    for (const hole of footprint.holes) net -= units(hole);
    const magnitude: number = roundDyadicQuotient(
      { significand: net < 0n ? -net : net, exponent: -2149 },
      { significand: 1n, exponent: 0 },
    );
    return net < 0n ? -magnitude : magnitude;
  }
  /**
   * Prepare whether an XZ point lies on the closed footprint surface.
   */
  export function prepareFootprintContains(
    footprint: IAutoMovieFootprint,
  ): (x: number, z: number) => boolean {
    return readFootprint(footprint, 0).contains;
  }

  function readFootprint(footprint: IAutoMovieFootprint, index: number): IFootprintReader {
    if (footprint.outer.doubleArea === 0)
      return { bounds: planEntry(index, 0, 0, 0, 0), contains: () => false };
    const { bounds, place } = readRing(footprint.outer, index);
    if (footprint.holes.length === 0)
      return { bounds, contains: (x, z) => place(x, z) !== "outside" };
    const holes = footprint.holes.map(readRing);
    const search = preparePlanSearch(holes.map((hole) => hole.bounds));
    return {
      bounds,
      contains: (x, z) => place(x, z) !== "outside" &&
        !search(x, z, (i) => holes[i]!.place(x, z) === "inside"),
    };
  }
  /**
   * Cut a footprint into convex pieces that have its own corners alone, wound from x toward z.
   * Two pieces that meet share whole sides. A footprint that bounds no region has none.
   */
  export function footprintConvexPieces(
    footprint: IAutoMovieFootprint,
  ): IAutoMovieVector3[][] {
    return divideFootprint(
      footprint,
      footprint.holes.length === 0 && isSimpleStrictlyConvex(footprint.outer.plan),
    );
  }
  /**
   * Choose an anchor from the widest convex piece.
   */
  export function footprintInteriorPoint(
    footprint: IAutoMovieFootprint,
  ): IAutoMovieFootprintInteriorPoint.IResult {
    // Hole-free simple strictly convex rings need no triangulation or convex merging.
    if (
      footprint.holes.length === 0 &&
      footprint.outer.doubleArea !== 0 &&
      isSimpleStrictlyConvex(footprint.outer.plan)
    ) {
      const plan = footprint.outer.plan;
      const origin = plan[0]!;
      let x: number = 0;
      let z: number = 0;
      for (const point of plan) {
        x += point.x - origin.x;
        z += point.y - origin.y;
        if (Math.abs(x) === Infinity || Math.abs(z) === Infinity) break;
      }
      if (Math.abs(x) === Infinity || Math.abs(z) === Infinity) {
        const centre = mean(plan.map(({ x, y }) => ({ x, y: 0, z: y })));
        return { x: centre.x, z: centre.z };
      }
      return { x: origin.x + x / plan.length, z: origin.y + z / plan.length };
    }
    let best: IAutoMovieVector3[] | null = null;
    let bestArea: number = 0;
    for (const piece of divideFootprint(footprint, false)) {
      const area: number = Math.abs(footprintDoubleArea(piece, "z"));
      if (area > bestArea) {
        best = piece;
        bestArea = area;
      }
    }
    if (best === null) return null;
    const { x, z }: IFootprintInteriorPointSum = mean(best);
    return { x, z };
  }
  /**
   * Prepare a borrowed world ring and its owned XZ projection.
   */
  export function footprintRing(
    points: readonly IAutoMovieVector3[],
  ): IAutoMovieFootprintRing {
    return footprintRingModule.footprintRing(points);
  }
  /**
   * Prepare the place of an XZ query against a ring, including its rim.
   */
  export function prepareFootprintRingPlacement(
    ring: IAutoMovieFootprintRing,
  ): (x: number, z: number) => AutoMovieRingPlacement {
    return readRing(ring, 0).place;
  }

  function readRing(ring: IAutoMovieFootprintRing, ordinal: number): IRingReader {
    return preparePlanRing(ring.plan, ordinal);
  }
  /**
   * Project a surface's outer ring and holes into a footprint record.
   */
  export function surfaceFootprint(
    surface: IAutoMovieSurface,
  ): IAutoMovieFootprint {
    return {
      outer: footprintRing(surface.polygon),
      holes: (surface.holes ?? []).map(
        (hole: IAutoMovieSurface["polygon"]): IAutoMovieFootprintRing =>
          footprintRing(hole),
      ),
    };
  }

  /**
   * Adapt a scalar ground height or preserve a supplied ground callback.
   */
  export function groundFunction(
    ground: number | ((x: number, z: number) => number),
  ): (x: number, z: number) => number {
    return typeof ground === "number" ? (): number => ground : ground;
  }

  /**
   * Prepare the height of the walkable ground under a point of a space, null where
   * there is none and where the ground may not be walked on.
   *
   * The ground is the topmost surface at or below the height from which the point asks,
   * and the topmost of all where it states none.
   */
  export function prepareHeightAt(
    space: IAutoMovieSpace,
    prepared: IAutoMoviePreparedSpace = AutoMovieGeometrySpace.prepareSpace(
      space,
    ),
  ): (x: number, z: number, below?: number) => number | null {
    const walkable: ReadonlySet<string> = new Set(space.walkable);
    const allowed: boolean[] = prepared.surfaces.map(({ surface }) => walkable.has(surface.id));
    const topmost = prepareTopmostSurface(prepared, readFootprint);
    return (x: number, z: number, below?: number): number | null => {
      const top = topmost(below === undefined ? { x, z } : { x, z, below });
      return top !== null && allowed[top.index] ? top.height : null;
    };
  }

  /**
   * Prepare whether the canonical walking-height query returns a height.
   */
  export function prepareIsWalkable(
    space: IAutoMovieSpace,
    prepared: IAutoMoviePreparedSpace = AutoMovieGeometrySpace.prepareSpace(
      space,
    ),
  ): (x: number, z: number, below?: number) => boolean {
    const height = prepareHeightAt(space, prepared);
    return (x: number, z: number, below?: number): boolean =>
      height(x, z, below) !== null;
  }

  /**
   * Prepare every authored surface's rings and areas for repeated space queries.
   */
  export function prepareSpace(
    space: IAutoMovieSpace,
  ): IAutoMoviePreparedSpace {
    return {
      space,
      surfaces: space.surfaces.map(prepareSurface),
    } satisfies IAutoMoviePreparedSpace;
  }

  /**
   * Prepare one borrowed surface and its actual outer-and-hole footprint.
   */
  export function prepareSurface(
    surface: IAutoMovieSurface,
  ): IAutoMoviePreparedSurface {
    return {
      surface,
      footprint: surfaceFootprint(surface),
    };
  }

  /**
   * Prepare the projection of footprint points straight down onto the ground of a
   * space. A point states the height from which it asks as `below`, and without one it
   * meets the topmost surface.
   */
  export function prepareSupportContacts(
    space: IAutoMovieSpace,
    prepared: IAutoMoviePreparedSpace = AutoMovieGeometrySpace.prepareSpace(
      space,
    ),
  ): (footprint: readonly IAutoMovieGroundQueryPoint[]) => IAutoMovieVector3[] {
    const topmost = prepareTopmostSurface(prepared, readFootprint);
    return (
      footprint: readonly IAutoMovieGroundQueryPoint[],
    ): IAutoMovieVector3[] => {
      const contacts: IAutoMovieVector3[] = [];
      for (const point of footprint) {
        const top = topmost(point);
        if (top === null) continue;
        contacts.push({ x: point.x, y: top.height, z: point.z });
      }
      return contacts;
    };
  }

  /**
   * Prepare the surface of a space that is the ground under a point, walkable or not.
   * It is chosen as by {@link prepareHeightAt}.
   */
  export function prepareSurfaceAt(
    space: IAutoMovieSpace,
    prepared: IAutoMoviePreparedSpace = AutoMovieGeometrySpace.prepareSpace(
      space,
    ),
  ): (x: number, z: number, below?: number) => IAutoMovieSurface | null {
    const topmost = prepareTopmostSurface(prepared, readFootprint);
    const surfaces = prepared.surfaces.map(({ surface }) => surface);
    return (x: number, z: number, below?: number): IAutoMovieSurface | null => {
      const top = topmost(below === undefined ? { x, z } : { x, z, below });
      return top === null ? null : surfaces[top.index]!;
    };
  }

  /**
   * Prepare a surface's actual outer-and-hole footprint for horizontal queries.
   */
  export function prepareSurfaceContains(
    surface: IAutoMovieSurface,
    prepared: IAutoMoviePreparedSurface = AutoMovieGeometrySpace.prepareSurface(
      surface,
    ),
  ): (x: number, z: number) => boolean {
    return prepareFootprintContains(prepared.footprint);
  }

  /**
   * Prepare a surface's height in metres at finite world XZ points.
   *
   * Supply an admitted height rule. The lattice reader interpolates
   * between stored knots and clamps coordinates outside its extent. If a
   * lattice sample is missing, it contributes zero to the interpolation.
   * Use `prepareSurfaceContains` separately when the query must lie in a
   * footprint.
   */
  export function prepareSurfaceHeightAt(
    surface: IAutoMovieHeightSurface,
  ): (x: number, z: number) => number {
    return prepareSurfaceGround(surface);
  }

  /**
   * The height rule of a ramp: the plane that climbs from one point to another
   * and stays level across that direction. Refuses two points at one place on
   * the ground plan.
   */
  export function slopeBetween(
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
  ): IAutoMovieHeightRule.IPlane {
    return slopeBetweenModule.slopeBetween(from, to);
  }
}

/** Keep the original surface ordinal for ties and consumer-specific lookups. */
function prepareTopmostSurface(
  prepared: IAutoMoviePreparedSpace,
  read: (footprint: IAutoMovieFootprint, index: number) => IFootprintReader,
): ReturnType<typeof prepareGroundUnder> {
  const ruleOf = prepareSurfaceGroundSample();
  const footprints = new Map<IAutoMovieFootprint, IFootprintReader>();
  return prepareGroundUnder(
    prepared.surfaces.map(({ surface, footprint }, index) => {
      let reader = footprints.get(footprint);
      if (reader === undefined) {
        reader = read(footprint, index);
        footprints.set(footprint, reader);
      }
      const { bounds, contains } = reader;
      return {
        bounds: bounds.index === index ? bounds : { ...bounds, index },
        contains: ({ x, z }) => contains(x, z),
        height: ruleOf(surface).height,
      };
    }),
  );
}

interface IRingReader {
  readonly bounds: IPlanEntry;
  readonly place: (x: number, z: number) => AutoMovieRingPlacement;
}

interface IFootprintReader {
  readonly bounds: IPlanEntry;
  readonly contains: (x: number, z: number) => boolean;
}

interface IFootprintInteriorPointSum {
  x: number;
  z: number;
}

/**
 * The convex pieces of a footprint, or none where it bounds no region.
 *
 * @param convex Whether it is one strictly convex ring without holes, which is
 *   its own only piece.
 */
function divideFootprint(
  { outer, holes }: IAutoMovieFootprint,
  convex: boolean,
): IAutoMovieVector3[][] {
  const region = canonicalRegion(outer.plan, holes.map(({ plan }) => plan), "footprint");
  if (!region.success) return [];
  const { points, rings } = region.value;
  if (convex) return [points.map(({ x, y }) => ({ x, y: 0, z: y }))];
  return joinConvexPieces(points, trianglesOf(points, rings)).map((piece) =>
    piece.map(
      (corner): IAutoMovieVector3 => ({
        x: points[corner]!.x,
        y: 0,
        z: points[corner]!.y,
      }),
    ),
  );
}

/**
 * Certify in O(n) that a closed 2D ring is simple and strictly convex:
 * every consecutive turn has the same strict exact sign and the edge direction
 * crosses the positive x-axis exactly once (turning number 1, ruling out stars).
 */
function isSimpleStrictlyConvex(
  plan: readonly { readonly x: number; readonly y: number }[],
): boolean {
  const n: number = plan.length;
  if (n < 3) return false;
  let expectedSign: number = 0;
  let crossings: number = 0;
  let prevUpper: boolean | undefined;
  for (let i: number = 0; i < n; ++i) {
    const a = plan[i]!;
    const b = plan[(i + 1) % n]!;
    const c = plan[(i + 2) % n]!;
    const turn: number = orient2d(a.x, a.y, b.x, b.y, c.x, c.y);
    if (turn === 0) return false;
    const sign: number = turn > 0 ? 1 : -1;
    if (expectedSign === 0) expectedSign = sign;
    else if (sign !== expectedSign) return false;
    const dx: number = b.x - a.x;
    const dy: number = b.y - a.y;
    if (dx === 0 && dy === 0) return false;
    const upper: boolean = dy > 0 || (dy === 0 && dx > 0);
    if (prevUpper !== undefined && prevUpper !== upper) ++crossings;
    prevUpper = upper;
  }
  const a0 = plan[0]!;
  const b0 = plan[1]!;
  const dx0: number = b0.x - a0.x;
  const dy0: number = b0.y - a0.y;
  const upper0: boolean = dy0 > 0 || (dy0 === 0 && dx0 > 0);
  if (prevUpper !== undefined && prevUpper !== upper0) ++crossings;
  // Exactly one lower->upper and one upper->lower transition = turning number 1.
  return crossings === 2;
}
