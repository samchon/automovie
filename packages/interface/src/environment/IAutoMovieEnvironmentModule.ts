import type { IAutoMovieError } from "../errors/IAutoMovieError";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieTransform } from "../geometry/IAutoMovieTransform";
import type { IAutoMovieEnvironmentContribution } from "./IAutoMovieEnvironmentContribution";

/**
 * A reusable definition that emits a module after the environment places it.
 *
 * @param context The occurrence's world frame, stable namespace and reference
 *   access.
 * @returns The admitted records or the findings that prevent this contribution.
 */
export type IAutoMovieEnvironmentModule = (
  context: IAutoMovieEnvironmentModule.IContext,
) => IAutoMovieEnvironmentModule.IResult;

/** The inputs and outcome of placing a module instance. */
export namespace IAutoMovieEnvironmentModule {
  /** The occurrence contribution or null when it cannot be constructed. */
  export type IResult = IAutoMovieResult<IAutoMovieEnvironmentContribution, IAutoMovieError, null>;

  /** The assigned instance identity, placement and dependency access. */
  export interface IContext {
    /** Stable occurrence namespace, including the environment id. */
    readonly id: string;

    /**
     * Seed for this occurrence, an integer derived from the recipe seed and
     * this occurrence's id, or undefined for the producer's unseeded defaults.
     */
    readonly seed: number | undefined;

    /** Instance frame in world metres with unit scale. */
    readonly frame: IAutoMovieTransform;

    /**
     * Look up another item's world-space origin or an anchor it exports during
     * construction.
     *
     * @param id Environment-relative item key or `item/anchor` path.
     * @returns The named rigid frame in world metres, or the findings from a
     *   dependency that could not be constructed.
     * @throws If the referenced name is absent or the requested dependency
     *   creates a cycle.
     */
    anchor(id: string): IAutoMovieResult<IAutoMovieTransform, IAutoMovieError, null>;
  }
}
