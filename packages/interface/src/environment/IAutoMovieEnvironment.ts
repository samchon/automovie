import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieModelPublication } from "../model";
import type { IAutoMovieWorldBounds } from "../production/scene/IAutoMovieWorldBounds";

/** Checked rest layout separating fixed environment geometry from movable placements. */
export interface IAutoMovieEnvironment {
  /** Declaration identity in the enclosing scope. */
  readonly id: string;

  /** Placed occurrences in declaration and expansion order. */
  readonly placements: readonly IAutoMovieEnvironment.IPlacement[];
  /** Includes isolated spaces with no routes or portals. */
  readonly spaces: readonly IAutoMovieEnvironment.ISpace[];
}

/** Resolved rest spaces and placements of an environment. */
export namespace IAutoMovieEnvironment {
  export interface ISpace {
    readonly id: string;
    readonly path: readonly [string, ...string[]];
    readonly surfaces: readonly string[];
    /**
     * Layer-to-world rigid frame whose local `+Y` is up for bodies standing on
     * this layer. Absent, the layer is upright in world axes.
     */
    readonly frame?: IAutoMovieRigidTransform;
  }

  /** Multiple occurrences can share one model publication. */
  export interface IPlacement {
    /** Qualified occurrence id, independent of the model's id. */
    readonly id: string;

    /** Owning entry before expansion. */
    readonly entryId: string;

    /** Literal segments from the environment root. Embedded slashes remain part of their id. */
    readonly path: readonly [string, ...string[]];

    /** Zero-based ordinal at each enclosing expansion, outermost first. Empty outside repeats. */
    readonly iterations: readonly number[];

    /** Model or constructed content to world at rest in metres. */
    readonly frame: IAutoMovieRigidTransform;

    /** Compiled model and content key, null for environment-built solids. */
    readonly model: IAutoMovieModelPublication | null;

    /** World rest extent in metres, null for an empty placement. */
    readonly bounds: IAutoMovieWorldBounds | null;

    /** Whether the root is fixed to the world. */
    readonly anchored: boolean;

    /** Parts welded to the world. Moving leaves remain separate. */
    readonly anchoredParts: readonly string[];
  }
}
