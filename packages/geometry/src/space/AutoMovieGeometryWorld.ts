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
import { representableBinary64 } from "../internal/binary64/representableBinary64";
import { planeHeight } from "../internal/surface-ground/planeHeight";
import { VISUAL_APPROXIMATION_POLICY } from "../internal/visual-tolerance/VISUAL_APPROXIMATION_POLICY";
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
    const result: IAutoMovieResult<
      IAutoMovieWorldSurface,
      IAutoMovieConstraintError,
      null
    > = prepareRamp(input);
    if (result.success) return result.value;
    throw new Error(result.errors[0]!.reason);
  }

  /**
   * Build a rectangular planar ramp and collect all independent field or plane faults.
   *
   * A ramp whose centreline, width, or plane cannot be represented has no usable surface.
   * The width at both ends and the heights of the plane miss by at most 0.5% of the
   * stated width and rise.
   */
  export function prepareRamp(
    input: IAutoMovieWorldRamp.IInput,
  ): IAutoMovieResult<IAutoMovieWorldSurface, IAutoMovieConstraintError, null> {
    const errors: IAutoMovieConstraintError[] = [];
    const fail = (
      path: string,
      value: unknown,
      expected: string,
      reason: string,
      fix: string,
    ): void => {
      errors.push({
        domain: "constraint",
        kind: "range",
        severity: "error",
        path,
        value,
        expected,
        reason,
        fix,
      });
    };
    const dx: number = input.to.x - input.from.x;
    const dz: number = input.to.z - input.from.z;
    const length: number = hypotBinary64(dx, dz);
    const halfWidth: number = input.width / 2;
    const basicReason: string = `World ramp "${input.id}" requires an id, distinct endpoints a representable distance apart, and a positive bounded width.`;
    if (input.id.trim().length <= 0)
      fail("$input.id", input.id, "A non-blank ramp identifier", basicReason, "Give the ramp a non-blank id.");
    if (!(length > 0 && length < Infinity))
      fail("$input.to", { from: input.from, to: input.to }, "Distinct endpoints a representable distance apart", basicReason, "Place the ramp endpoints a positive representable distance apart.");
    if (!(halfWidth > 0 && halfWidth < Infinity))
      fail("$input.width", input.width, "A positive bounded width in metres", basicReason, "Set the ramp width to a positive representable number of metres.");
    const planeReason: string = `World ramp "${input.id}" requires representable footprint widths and plane heights.`;
    if (!representableBinary64(input.rise))
      fail("$input.rise", input.rise, "A representable ramp rise", planeReason, "Keep the ramp rise within representable range.");
    if (!representableBinary64(input.baseHeight))
      fail("$input.baseHeight", input.baseHeight, "A representable base height", planeReason, "Keep the base height within representable range.");
    if (errors.length > 0) return { success: false, value: null, errors };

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
    // Far from the origin the corners round to a strip of another width.
    const missed: number = VISUAL_APPROXIMATION_POLICY.maxRelativeSize * input.width;
    const representedWidth: boolean =
      Math.abs(fromWidth - input.width) <= missed && Math.abs(toWidth - input.width) <= missed;
    if (representedWidth === false)
      fail("$input.width", input.width, "Footprint widths within 0.5% of the stated one at both ramp ends", planeReason, "Increase the width or move the ramp closer to the origin.");
    // A nonzero rise needs a representable grade with the same sign.
    const representedGrade: boolean = Math.abs(grade) < Infinity &&
      (input.rise === 0 || Math.abs(grade) > 0);
    if (representedGrade === false)
      fail("$input.rise", input.rise, "A representable ramp grade", planeReason, "Keep the ramp rise proportional to its span.");
    const slopeX: number = grade * ux;
    const slopeZ: number = grade * uz;
    const top: number = input.baseHeight + input.rise;
    // Adding the requested rise can overflow before the plane is evaluated.
    if (!representableBinary64(top))
      fail("$input.baseHeight", input.baseHeight, "Representable ramp plane heights", planeReason, "Keep baseHeight, rise and coordinates within representable range.");
    if (errors.length > 0) return { success: false, value: null, errors };
    const originHeight: number = planeHeight(input.baseHeight, -slopeX, -slopeZ, input.from.x, input.from.z);
    // A level strip has to keep its height exactly.
    const limit: number = VISUAL_APPROXIMATION_POLICY.maxRelativeSize * Math.abs(input.rise);
    const represents = (point: IAutoMovieWorldRamp.IInput["from"], expected: number): boolean =>
      Math.abs(planeHeight(originHeight, slopeX, slopeZ, point.x, point.z) - expected) <= limit;
    // Translating the plane to the world origin can overflow.
    if (!representableBinary64(originHeight))
      fail("$input.baseHeight", input.baseHeight, "Representable ramp plane heights", planeReason, "Keep baseHeight, rise and coordinates within representable range.");
    else {
      const represented: boolean =
        represents(input.from, input.baseHeight) && represents(input.to, top) &&
        represents(fromLeft, input.baseHeight) && represents(fromRight, input.baseHeight) &&
        represents(toLeft, top) && represents(toRight, top) &&
        Math.abs((top - input.baseHeight) - input.rise) <= limit;
      if (represented === false)
        fail("$input.baseHeight", input.baseHeight, "A plane retaining both end heights and the rise", planeReason, "Move the ramp closer to the origin so the plane can represent its heights.");
    }
    if (errors.length > 0) return { success: false, value: null, errors };

    return {
      success: true,
      value: {
        id: input.id,
        polygon: [fromLeft, toLeft, toRight, fromRight],
        height: {
          kind: "plane",
          originHeight,
          slopeX,
          slopeZ,
        },
        walkable: input.walkable,
      },
    };
  }

  /**
   * Build a flat surface at the supplied height, cloning its XZ footprint.
   */
  export function terrain(
    input: IAutoMovieWorldTerrain.IInput,
  ): IAutoMovieWorldSurface {
    return {
      id: input.id,
      polygon: input.polygon.map(({ x, z }) => ({ x, z })),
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
    const ordered: readonly IAutoMovieWorldSurface[] = surfaces.slice();
    const index = prepareGroundSurfaceIndex(ordered);
    return (point: IAutoMovieGroundQueryPoint): IAutoMovieWorldSurface | null =>
      ordered[index(point)] ?? null;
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
