import type {
  IAutoMovieConstraintError,
  IAutoMovieGroundQueryPoint,
  IAutoMovieResult,
  IAutoMovieWorldGroundSample,
  IAutoMovieWorldHeightfield,
  IAutoMovieWorldRamp,
  IAutoMovieWorldSurface,
  IAutoMovieWorldTerrain,
} from "@automovie/interface";

import { hypotBinary64 } from "../internal/binary64/binary64Operations";
import { prepareReadGroundHeight } from "../internal/world-surface-height/prepareReadGroundHeight";
import { prepareReadGroundSample } from "../internal/world-surface-height/prepareReadGroundSample";
import { prepareWorldGround } from "../internal/world-surface-height/prepareWorldGround";
import { prepareWorldHeightfield } from "../internal/world-surface-height/prepareWorldHeightfield";
import { prepareWorldSurfaceHeight } from "../internal/world-surface-height/prepareWorldSurfaceHeight";

/** Construct and query authored world ground in metres with Y up. */
export namespace AutoMovieGeometryWorld {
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
    const length: number = hypotBinary64(dx, dz);
    const halfWidth: number = input.width / 2;
    // Opposite endpoints can overflow the ramp length.
    if (
      input.id.trim().length <= 0 ||
      length <= 0 || length === Infinity || halfWidth <= 0 || halfWidth === Infinity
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
    // The rise divided by a short length can overflow before projection.
    if (Math.abs(grade) === Infinity)
      throw new Error(`World ramp "${input.id}" requires representable footprint widths and plane heights.`);
    const slopeX: number = grade * ux;
    const slopeZ: number = grade * uz;
    const xRise: number = slopeX * input.from.x;
    const zRise: number = slopeZ * input.from.z;
    // Reject overflowing products before opposite signs can cancel.
    if (Math.abs(xRise) === Infinity || Math.abs(zRise) === Infinity)
      throw new Error(`World ramp "${input.id}" requires representable footprint widths and plane heights.`);
    const originHeight: number = input.baseHeight - (xRise + zRise);
    if (
      fromWidth <= 0 || fromWidth === Infinity ||
      toWidth <= 0 || toWidth === Infinity ||
      (grade === 0 && input.rise !== 0) ||
      Math.abs(originHeight) === Infinity ||
      Math.abs(input.baseHeight + input.rise) === Infinity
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
   * Prepare the index of the surface that is the ground under a point: the topmost
   * one at or below the height from which the point asks. Footprint edges count as
   * inside. The reader returns -1 when there is none.
   */
  export function prepareGroundSurfaceIndex(
    surfaces: readonly IAutoMovieWorldSurface[],
  ): (point: IAutoMovieGroundQueryPoint) => number {
    const under = prepareWorldGround(surfaces);
    return (point: IAutoMovieGroundQueryPoint): number => under(point)?.index ??
      -1;
  }

  /**
   * Prepare the surface that is the ground under a point, null when there is none.
   * It is chosen as by {@link prepareGroundSurfaceIndex}.
   */
  export function prepareGroundSurface(
    surfaces: readonly IAutoMovieWorldSurface[],
  ): (point: IAutoMovieGroundQueryPoint) => IAutoMovieWorldSurface | null {
    const index = prepareGroundSurfaceIndex(surfaces);
    return (point: IAutoMovieGroundQueryPoint): IAutoMovieWorldSurface | null =>
      surfaces[index(point)] ?? null;
  }

  /**
   * Prepare world Y of the ground under a point, null when there is none. The
   * surface is chosen as by {@link prepareGroundSurfaceIndex}.
   */
  export function prepareGroundHeight(
    surfaces: readonly IAutoMovieWorldSurface[],
  ): (point: IAutoMovieGroundQueryPoint) => number | null {
    return prepareReadGroundHeight(surfaces);
  }

  /**
   * Prepare world height and the upward normal of the ground under a point, null
   * when there is none. The surface is chosen as by
   * {@link prepareGroundSurfaceIndex}. On a heightfield
   * seam, the normal uses the same cell as the height lookup. An axis clamped
   * beyond the lattice contributes zero slope.
   *
   * @param surfaces Authored world surfaces.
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
