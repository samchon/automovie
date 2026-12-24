import type { IAutoMovieGeometryError } from "../../errors/IAutoMovieGeometryError";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { IAutoMovieSupportSectionVertex } from "../mesh/IAutoMovieSupportSectionVertex";

/** Preparation and reuse of fixed-direction convex section intersection. */
export namespace IAutoMovieCreateSupportSectionQuery {
  /**
   * Fixed oriented unit half-plane directions for reusable section queries.
   *
   * Preparation sorts the directions by exact angle. Each query sweeps over them
   * once, so its cost grows with the number of planes.
   */
  export interface IInput {
    /**
     * Ordered dense finite unit normals, in the two coordinates of any plane,
     * surrounding a bounded chart.
     * Preparation copies them. Supply a bounded plane population.
     */
    normals: readonly (readonly [number, number])[];

    /**
     * Finite threshold strictly between zero and one, for a caller whose later
     * work needs well separated planes: a corner with a nonparallel tight pair of
     * smaller absolute determinant refuses. Omit it to accept corners of any
     * angle.
     */
    minimumDirectionSine?: number;
  }

  /**
   * Synchronous fixed-normal query taking one finite metre offset per normal
   * and returning a new counterclockwise polygon.
   *
   * Each call takes offsets in original direction order and reports a refusal
   * when the half-planes do not produce an admissible polygon.
   */
  export type Query = (
    offsets: readonly number[],
  ) => IAutoMovieResult<IAutoMovieSupportSectionVertex[], IAutoMovieGeometryError, null>;
}
