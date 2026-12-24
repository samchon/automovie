import type {
  IAutoMovieConstraintError,
  IAutoMovieGroundQueryPoint,
  IAutoMovieResult,
  IAutoMovieWorldBlock,
  IAutoMovieWorldGroundSample,
  IAutoMovieWorldHeightfield,
  IAutoMovieWorldPlacement,
  IAutoMovieWorldRamp,
  IAutoMovieWorldSurface,
  IAutoMovieWorldTerrain,
} from "@automovie/interface";

import { inspectWorldPlacements } from "../internal/world-placement/inspectWorldPlacements";
import { standBlock } from "../internal/world-placement/standBlock";
import { prepareReadGroundHeight } from "../internal/world-surface-height/prepareReadGroundHeight";
import { prepareReadGroundSample } from "../internal/world-surface-height/prepareReadGroundSample";
import { prepareSurfaceContainsPoint } from "../internal/world-surface-height/prepareSurfaceContainsPoint";
import { prepareWorldHeightfield } from "../internal/world-surface-height/prepareWorldHeightfield";
import { prepareWorldSurfaceHeight } from "../internal/world-surface-height/prepareWorldSurfaceHeight";

/** Construct, query and inspect authored world geometry in metres with Y up. */
export namespace AutoMovieGeometryWorld {
  /**
   * Stand an upright primitive solid on a point, with the model and node that
   * show it and the box in the world that it fills. A size that vanishes or
   * overflows at that point is a finding, and then there is no block.
   */
  export function block(
    input: IAutoMovieWorldBlock.IInput,
  ): IAutoMovieResult<IAutoMovieWorldBlock, IAutoMovieConstraintError, null> {
    return standBlock(input);
  }

  /**
   * Name every contradiction of a world layout, none when it holds.
   *
   * It tells first the pairs of bodies whose boxes share volume, then the
   * bodies without one surface below their whole footprint, then the routes
   * that a body blocks, seen from above and over their whole width, then the
   * landmarks reached from no walkable surface and no route. Boxes may touch
   * each other, but not the width of a route. The heights of a surface are read
   * below the corners of a footprint, so a rise between these is not seen.
   */
  export function inspectPlacements(
    input: IAutoMovieWorldPlacement.IInput,
  ): readonly IAutoMovieConstraintError[] {
    return inspectWorldPlacements(input);
  }

  /**
   * Bake a world-height callback into a rectangular, row-major lattice. The
   * callback runs once per point in increasing Z row and X column order.
   * Invalid lattice dimensions, coordinates, or sampled heights throw.
   */
  export function heightfield(
    input: IAutoMovieWorldHeightfield.IInput,
  ): IAutoMovieWorldSurface {
    const result: IAutoMovieResult<
      IAutoMovieWorldSurface,
      IAutoMovieConstraintError,
      null
    > = prepareWorldHeightfield(input);
    if (result.success) return result.value;
    const first: IAutoMovieConstraintError = result.errors[0]!;
    if (first.path === "$input") throw new RangeError(first.reason);
    throw new Error(first.reason);
  }

  /**
   * Bake an authored world lattice and locate refused fields or sample cells.
   *
   * A lattice that cannot supply every height has no usable surface. The
   * height callback owns any exception it throws itself.
   */
  export function prepareHeightfield(
    input: IAutoMovieWorldHeightfield.IInput,
  ): IAutoMovieResult<IAutoMovieWorldSurface, IAutoMovieConstraintError, null> {
    return prepareWorldHeightfield(input);
  }

  /**
   * Build a rectangular planar ramp with the given centreline, width, and rise.
   * The two ends lie at the base height and base height plus rise. A collapsed
   * width, invalid centreline, or unrepresentable plane throws.
   */
  export function ramp(
    input: IAutoMovieWorldRamp.IInput,
  ): IAutoMovieWorldSurface {
    const dx: number = input.to.x - input.from.x;
    const dz: number = input.to.z - input.from.z;
    const length: number = Math.hypot(dx, dz);
    const halfWidth: number = input.width / 2;
    // A ramp's surface mesh needs bounded geometry, so an infinite width is refused.
    if (
      input.id.trim().length <= 0 ||
      length <= 0 ||
      length >= Infinity ||
      halfWidth <= 0 ||
      halfWidth >= Infinity
    )
      throw new Error(
        `World ramp "${input.id}" requires an id, distinct endpoints a representable distance apart, and a positive bounded width.`,
      );

    // Unit directions keep the width and slope independent of a squared span
    // that can overflow or underflow despite representable geometry.
    const ux: number = dx / length;
    const uz: number = dz / length;
    const ox: number = -uz * halfWidth;
    const oz: number = ux * halfWidth;
    const fromLeft: IAutoMovieWorldRamp.IInput["from"] = {
      x: input.from.x + ox,
      z: input.from.z + oz,
    };
    const toLeft: IAutoMovieWorldRamp.IInput["to"] = {
      x: input.to.x + ox,
      z: input.to.z + oz,
    };
    const toRight: IAutoMovieWorldRamp.IInput["to"] = {
      x: input.to.x - ox,
      z: input.to.z - oz,
    };
    const fromRight: IAutoMovieWorldRamp.IInput["from"] = {
      x: input.from.x - ox,
      z: input.from.z - oz,
    };

    const fromWidth: number =
      (fromRight.x - fromLeft.x) * uz + (fromLeft.z - fromRight.z) * ux;
    const toWidth: number =
      (toRight.x - toLeft.x) * uz + (toLeft.z - toRight.z) * ux;
    const grade: number = input.rise / length;
    const slopeX: number = grade * ux;
    const slopeZ: number = grade * uz;
    const originHeight: number =
      input.baseHeight - (slopeX * input.from.x + slopeZ * input.from.z);
    if (
      fromWidth <= 0 ||
      fromWidth >= Infinity ||
      toWidth <= 0 ||
      toWidth >= Infinity ||
      (grade === 0 && input.rise !== 0) ||
      Math.abs(originHeight) >= Infinity ||
      Math.abs(input.baseHeight + input.rise) >= Infinity
    )
      throw new Error(
        `World ramp "${input.id}" requires representable footprint widths and plane heights.`,
      );

    return {
      id: input.id,
      polygon: [fromLeft, toLeft, toRight, fromRight],
      height: {
        kind: "plane",
        originHeight,
        slopeX,
        slopeZ,
      },
      walkable: input.walkable,
    };
  }

  /** Build a flat surface at the supplied height, cloning its XZ footprint. */
  export function terrain(
    input: IAutoMovieWorldTerrain.IInput,
  ): IAutoMovieWorldSurface {
    return {
      id: input.id,
      polygon: structuredClone(input.polygon),
      height: { kind: "constant", value: input.height },
      walkable: input.walkable,
    };
  }

  /**
   * Prepare the index of the first declared surface whose footprint contains an
   * XZ point. Footprint edges count as inside. The reader returns -1 when no
   * surface contains it.
   */
  export function prepareGroundSurfaceIndex(
    surfaces: readonly IAutoMovieWorldSurface[],
  ): (point: IAutoMovieGroundQueryPoint) => number {
    const contains: ((point: IAutoMovieGroundQueryPoint) => boolean)[] =
      surfaces.map(
        (
          surface: IAutoMovieWorldSurface,
        ): ((point: IAutoMovieGroundQueryPoint) => boolean) =>
          prepareSurfaceContainsPoint(surface.polygon),
      );
    return (point: IAutoMovieGroundQueryPoint): number => {
      let index: number = 0;
      while (index < contains.length && !contains[index]!(point)) ++index;
      return index < contains.length ? index : -1;
    };
  }

  /**
   * Prepare the first declared surface whose footprint contains an XZ point.
   * Footprint edges count as inside. The reader returns null when no surface
   * contains it.
   */
  export function prepareGroundSurface(
    surfaces: readonly IAutoMovieWorldSurface[],
  ): (point: IAutoMovieGroundQueryPoint) => IAutoMovieWorldSurface | null {
    const readers: readonly {
      surface: IAutoMovieWorldSurface;
      contains: (point: IAutoMovieGroundQueryPoint) => boolean;
    }[] = surfaces.map(
      (
        surface: IAutoMovieWorldSurface,
      ): {
        surface: IAutoMovieWorldSurface;
        contains: (point: IAutoMovieGroundQueryPoint) => boolean;
      } => ({
        surface,
        contains: prepareSurfaceContainsPoint(surface.polygon),
      }),
    );
    return (point: IAutoMovieGroundQueryPoint): IAutoMovieWorldSurface | null =>
      readers.find(
        ({
          contains,
        }: {
          contains: (point: IAutoMovieGroundQueryPoint) => boolean;
        }): boolean => contains(point),
      )?.surface ?? null;
  }

  /**
   * Prepare world Y at an XZ point from the first containing surface, null when
   * no surface contains the point.
   */
  export function prepareGroundHeight(
    surfaces: readonly IAutoMovieWorldSurface[],
  ): (point: IAutoMovieGroundQueryPoint) => number | null {
    return prepareReadGroundHeight(surfaces);
  }

  /**
   * Prepare world height and the upward normal from the first containing
   * surface. Return null when no footprint contains the XZ position. On a heightfield
   * seam, the normal uses the same cell as the height lookup. An axis clamped
   * beyond the lattice contributes zero slope.
   *
   * @param surfaces Authored world surfaces in declaration order.
   * @returns A reader of the height and normal of the selected support at a
   *   world plan position in metres.
   */
  export function prepareGroundSample(
    surfaces: readonly IAutoMovieWorldSurface[],
  ): (point: IAutoMovieGroundQueryPoint) => IAutoMovieWorldGroundSample | null {
    return prepareReadGroundSample(surfaces);
  }

  /**
   * Prepare one surface's height rule independently of its footprint.
   * Heightfield reads interpolate between samples and clamp beyond the
   * lattice.
   */
  export function prepareSurfaceHeight(
    surface: IAutoMovieWorldSurface,
  ): (point: IAutoMovieGroundQueryPoint) => number {
    return prepareWorldSurfaceHeight(surface);
  }
}
