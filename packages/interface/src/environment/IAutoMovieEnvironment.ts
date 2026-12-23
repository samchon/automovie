import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieModelPublication } from "../model";
import type { IAutoMovieWorldBounds } from "../production/scene/IAutoMovieWorldBounds";

/**
 * Checked rest layout. Drake geometry_state.cc:435–468 distinguishes fixed geometry.
 *
 * @todo Waits for the compiler to read a scene's surroundings from one root
 *   that lists placed models and surfaces. Then that one root replaces this
 *   type.
 */
export interface IAutoMovieEnvironment {
  /** Declaration identity in the enclosing scope. */
  readonly id: string;

  /** Placed occurrences in declaration and expansion order. */
  readonly placements: readonly IAutoMovieEnvironment.IPlacement[];
  /** Includes isolated spaces with no routes or portals. */
  readonly spaces: readonly IAutoMovieEnvironment.ISpace[];
}

/** Resolved frames follow SDFormat FrameSemantics.cc:1745–1783. */
export namespace IAutoMovieEnvironment {
  export interface ISpace {
    readonly id: string;
    readonly path: readonly [string, ...string[]];
    readonly surfaces: readonly string[];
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

    /** Form identity for built geometry or the model's resolved form. */
    readonly formKey: string;

    /** World rest extent in metres, null for an empty placement. */
    readonly bounds: IAutoMovieWorldBounds | null;

    /** Whether the root is fixed to the world. */
    readonly anchored: boolean;

    /** Parts welded to the world. Moving leaves remain separate. */
    readonly anchoredParts: readonly string[];
  }
}
