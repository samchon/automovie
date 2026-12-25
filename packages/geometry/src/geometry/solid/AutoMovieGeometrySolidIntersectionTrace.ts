import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { solidIntersectionTraceAtlas } from "../../internal/solid-trace/solidIntersectionTraceAtlas";
import { solidIntersectionTraceBeyond } from "../../internal/solid-trace/solidIntersectionTraceBeyond";
import { solidIntersectionTraceCreate } from "../../internal/solid-trace/solidIntersectionTraceCreate";
import type { IAutoMovieSolidAtlas } from "./IAutoMovieSolidAtlas";
import type { IAutoMovieSolidHost } from "./IAutoMovieSolidHost";
import type { IAutoMovieSolidIntersection } from "./IAutoMovieSolidIntersection";
import type { IAutoMovieSolidSurface } from "./IAutoMovieSolidSurface";

/**
 * The trace of an intersection with its step counts given, and the readers of its
 * host and domain.
 */
export namespace AutoMovieGeometrySolidIntersectionTrace {
  /**
   * Trace the closed curve from its seed.
   *
   * @param input The two surfaces, the seed, the parameter and the trace's
   *   limits.
   * @param walkSteps Steps that the first walk may take for each traced point.
   * @param walkPoints Resampled points of the arclength spline for each traced
   *   point.
   * @returns The curve and its diagnostics.
   */
  export function create(
    input: IAutoMovieSolidIntersection.IInput,
    walkSteps: number,
    walkPoints: number,
  ): IAutoMovieSolidIntersection.IResult {
    return solidIntersectionTraceCreate(input, walkSteps, walkPoints);
  }

  /**
   * Where a surface's `u` lies past its declared domain, if it does.
   *
   * @param surface The surface.
   * @param u Its first chart parameter.
   * @returns A description with the numbers, or null inside the domain or
   *   without one.
   */
  export function beyond(
    surface: IAutoMovieSolidSurface,
    u: number,
  ): IAutoMovieResult<null, IAutoMovieGeometryError, null> {
    return solidIntersectionTraceBeyond(surface, u);
  }

  /**
   * A host as an atlas: itself, or a single surface as the atlas of one face
   * whose region is all of its chart.
   *
   * @param host The host.
   * @returns The atlas.
   */
  export function atlas(
    host: IAutoMovieSolidHost,
  ): IAutoMovieSolidAtlas {
    return solidIntersectionTraceAtlas(host);
  }
}
