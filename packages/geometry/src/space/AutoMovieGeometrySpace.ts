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

import { hypotBinary64 } from "../internal/binary64/binary64Operations";
import { placeWeldDistance } from "../internal/mesh-topology/placeWeldDistance";
import { placeInRing } from "../internal/planar-outline/placeInRing";
import { canonicalRegion } from "../internal/planar-region/canonicalRegion";
import { trianglesOf } from "../internal/planar-region/trianglesOf";
import { joinConvexPieces } from "../internal/planar-triangulation/joinConvexPieces";
import { footprintRing as footprintRingOf } from "../internal/space-footprint/footprintRing";
import { prepareGroundUnder } from "../internal/surface-ground/prepareGroundUnder";
import { prepareSurfaceGround } from "../internal/surface-ground/prepareSurfaceGround";
import { slopeBetween as internalSlopeBetween } from "../internal/surface-ground/slopeBetween";
import { AutoMovieGeometryMath } from "../math/algebra/AutoMovieGeometryMath";

/** Canonical operations over authored space footprints. */
export namespace AutoMovieGeometrySpace {
  /** Plan area in square metres, with hole areas subtracted. */
  export function footprintArea(footprint: IAutoMovieFootprint): number {
    return footprint.holes.reduce(
      (area: number, hole: IAutoMovieFootprintRing): number =>
        area - Math.abs(hole.doubleArea) / 2,
      Math.abs(footprint.outer.doubleArea) / 2,
    );
  }
  /** Prepare whether an XZ point lies on the closed footprint surface. */
  export function prepareFootprintContains(
    footprint: IAutoMovieFootprint,
  ): (x: number, z: number) => boolean {
    if (footprint.outer.doubleArea === 0) return (): boolean => false;
    const outer: (x: number, z: number) => AutoMovieRingPlacement =
      prepareFootprintRingPlacement(footprint.outer);
    const holes: ((x: number, z: number) => AutoMovieRingPlacement)[] =
      footprint.holes.map(prepareFootprintRingPlacement);
    return (x: number, z: number): boolean =>
      outer(x, z) !== "outside" &&
      holes.every(
        (hole: (x: number, z: number) => AutoMovieRingPlacement): boolean =>
          hole(x, z) !== "inside",
      );
  }
  /**
   * Cut a footprint into convex pieces that have its own corners alone, wound from x toward z.
   * Two pieces that meet share whole sides. A footprint that bounds no region has none.
   */
  export function footprintConvexPieces(
    footprint: IAutoMovieFootprint,
  ): IAutoMovieVector3[][] {
    const region = canonicalRegion(
      footprint.outer.plan,
      footprint.holes.map(({ plan }) => plan),
      "footprint",
    );
    if (!region.success) return [];
    const { points, rings } = region.value;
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
  /** Choose an anchor from the widest convex piece. */
  export function footprintInteriorPoint(
    footprint: IAutoMovieFootprint,
  ): IAutoMovieFootprintInteriorPoint.IResult {
    let best: IAutoMovieVector3[] | null = null;
    let bestArea: number = 0;
    for (const piece of footprintConvexPieces(footprint)) {
      const area: number = Math.abs(footprintRing(piece).doubleArea);
      if (area > bestArea) {
        best = piece;
        bestArea = area;
      }
    }
    if (best === null) return null;
    const sum: IFootprintInteriorPointSum = best.reduce(
      (
        total: { x: number; z: number },
        point: IAutoMovieVector3,
      ): { x: number; z: number } => ({
        x: total.x + point.x,
        z: total.z + point.z,
      }),
      { x: 0, z: 0 },
    );
    return { x: sum.x / best.length, z: sum.z / best.length };
  }
  /** Prepare a borrowed world ring and its owned XZ projection. */
  export function footprintRing(
    points: readonly IAutoMovieVector3[],
  ): IAutoMovieFootprintRing {
    return footprintRingOf(points);
  }
  /** Prepare the place of an XZ query against a ring, including its rim. */
  export function prepareFootprintRingPlacement(
    ring: IAutoMovieFootprintRing,
  ): (x: number, z: number) => AutoMovieRingPlacement {
    if (ring.points.length < 3) return (): AutoMovieRingPlacement => "outside";
    let minX: number = Infinity;
    let minZ: number = Infinity;
    let maxX: number = -Infinity;
    let maxZ: number = -Infinity;
    let shortest: number = Infinity;
    let longest: number = 0;
    const nearest: readonly ((
      probe: IFootprintRingPlacementProbe,
    ) => IAutoMovieVector3)[] = ring.points.map(
      (
        point: IAutoMovieVector3,
        index: number,
      ): ((probe: IFootprintRingPlacementProbe) => IAutoMovieVector3) => {
        const next: IAutoMovieVector3 =
          ring.points[(index + 1) % ring.points.length]!;
        const start: IFootprintRingPlacementProbe = {
          x: point.x,
          y: 0,
          z: point.z,
        };
        const end: IFootprintRingPlacementProbe = { x: next.x, y: 0, z: next.z };
        const dx: number = end.x - start.x;
        const dz: number = end.z - start.z;
        const span: number = Math.max(Math.abs(dx), Math.abs(dz));
        if (span > 0) shortest = Math.min(shortest, span);
        longest = Math.max(longest, span);
        // The witness uses the same rounded interpolation even at t = 1.
        const endX: number = start.x + dx;
        const endZ: number = start.z + dz;
        minX = Math.min(minX, start.x, endX);
        minZ = Math.min(minZ, start.z, endZ);
        maxX = Math.max(maxX, start.x, endX);
        maxZ = Math.max(maxZ, start.z, endZ);
        return AutoMovieGeometryMath.prepareClosestPointOnSegmentXZ(start, end);
      },
    );
    // The raw differences are at most twice this limit. Their planar norm
    // stays finite, and the largest component of a nonzero span scales to
    // at least 2 * sqrt(Number.MIN_VALUE), so its square stays nonzero.
    const safeMagnitude: number = Math.min(
      Number.MAX_VALUE / 4,
      shortest / (4 * Math.sqrt(Number.MIN_VALUE)),
    );
    const bounded: boolean =
      Math.max(
        longest,
        Math.abs(minX),
        Math.abs(minZ),
        Math.abs(maxX),
        Math.abs(maxZ),
      ) <= safeMagnitude;
    const rim: number = placeWeldDistance(
      ring.points.map(({ x, z }) => ({ x, z })),
    );
    return (x: number, z: number): AutoMovieRingPlacement => {
      const near: number = Math.max(rim, placeWeldDistance([{ x, z }]));
      const missesRim: boolean =
        bounded &&
        (minX - x > near ||
          x - maxX > near ||
          minZ - z > near ||
          z - maxZ > near) &&
        Math.max(Math.abs(x), Math.abs(z)) <= safeMagnitude;
      if (!missesRim) {
        const probe: IFootprintRingPlacementProbe = { x, y: 0, z };
        for (const closest of nearest) {
          const foot: IAutoMovieVector3 = closest(probe);
          if (hypotBinary64(x - foot.x, z - foot.z) <= near) return "boundary";
        }
      }
      return placeInRing({ x, y: z }, ring.plan) >= 0 ? "inside" : "outside";
    };
  }
  /** Project a surface's outer ring and holes into a footprint record. */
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

  /** Adapt a scalar ground height or preserve a supplied ground callback. */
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
    const topmost: ITopmostReader<boolean> =
      prepareTopmostSurface(prepared, (surface: IAutoMovieSurface): boolean =>
        space.walkable.includes(surface.id),
      );
    return (x: number, z: number, below?: number): number | null => {
      const top: ITopmostSurface<boolean> | null = topmost(x, z, below);
      return top === null || !top.tag ? null : top.height;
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

  /** Prepare every authored surface's rings and areas for repeated space queries. */
  export function prepareSpace(
    space: IAutoMovieSpace,
  ): IAutoMoviePreparedSpace {
    return {
      space,
      surfaces: space.surfaces.map(prepareSurface),
    } satisfies IAutoMoviePreparedSpace;
  }

  /** Prepare one borrowed surface and its actual outer-and-hole footprint. */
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
  ): (footprint: readonly IAutoMovieGroundQueryPoint[]) => IAutoMovieVector3[] {
    const topmost: ITopmostReader<null> =
      prepareTopmostSurface(
        AutoMovieGeometrySpace.prepareSpace(space),
        (): null => null,
      );
    return (
      footprint: readonly IAutoMovieGroundQueryPoint[],
    ): IAutoMovieVector3[] => {
      const contacts: IAutoMovieVector3[] = [];
      for (const point of footprint) {
        const top: ITopmostSurface<null> | null = topmost(
          point.x,
          point.z,
          point.below,
        );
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
    const topmost: ITopmostReader<null> =
      prepareTopmostSurface(prepared, (): null => null);
    return (x: number, z: number, below?: number): IAutoMovieSurface | null => {
      const top: ITopmostSurface<null> | null = topmost(x, z, below);
      return top === null ? null : top.surface;
    };
  }

  /** Prepare a surface's actual outer-and-hole footprint for horizontal queries. */
  export function prepareSurfaceContains(
    surface: IAutoMovieSurface,
  ): (x: number, z: number) => boolean {
    return prepareFootprintContains(prepareSurface(surface).footprint);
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
    return internalSlopeBetween(from, to);
  }
}

/*
 * The topmost surface of a prepared space at one point.
 */
interface ITopmostSurface<Tag> {
  /*
   * The surface.
   */
  surface: IAutoMovieSurface;

  /*
   * What the caller read of the surface once, when preparing.
   */
  tag: Tag;

  /*
   * Its height there, metres.
   */
  height: number;
}

/* The topmost surface at or below a height, or of all where none is stated. */
type ITopmostReader<Tag> = (
  x: number,
  z: number,
  below?: number,
) => ITopmostSurface<Tag> | null;

/*
 * Prepare a space for the ground under a point. `tag` reads each surface once.
 */
function prepareTopmostSurface<Tag>(
  prepared: IAutoMoviePreparedSpace,
  tag: (surface: IAutoMovieSurface) => Tag,
): ITopmostReader<Tag> {
  const rows = prepared.surfaces.map(({ surface }) => ({
    surface,
    tag: tag(surface),
  }));
  const under = prepareGroundUnder(
    prepared.surfaces.map(({ surface, footprint }) => {
      const contains = AutoMovieGeometrySpace.prepareFootprintContains(
        footprint,
      );
      return {
        contains: ({ x, z }) => contains(x, z),
        height: prepareSurfaceGround(surface),
      };
    }),
  );
  return (
    x: number,
    z: number,
    below?: number,
  ): ITopmostSurface<Tag> | null => {
    const hit = under({ x, z, ...(below === undefined ? {} : { below }) });
    return hit && { ...rows[hit.index]!, height: hit.height };
  };
}

interface IFootprintInteriorPointSum {
  x: number;
  z: number;
}

interface IFootprintRingPlacementProbe {
  x: number;
  y: number;
  z: number;
}
