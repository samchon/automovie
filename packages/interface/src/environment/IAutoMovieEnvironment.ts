import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector2 } from "../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieModelPublication } from "../model";
import type { IAutoMovieWorldBounds } from "../production/scene/IAutoMovieWorldBounds";
import type { IAutoMovieRigMass } from "../rig/IAutoMovieRigMass";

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

    /** The opening left by a built piece when its staged body takes over. */
    readonly release?: IWallRelease | ISlabRelease;
  }

  /** A floor, ceiling or roof cut, in the placement's local frame. */
  export interface ISlabRelease {
    readonly type: "floor" | "ceiling" | "roof";
    readonly layer: string;
    readonly spaceId: string | null;
    readonly face: string;
    readonly outline: readonly IAutoMovieVector2[];
    /** Heights at the vertices of the room-facing surface, in metres. */
    readonly heights: readonly number[];
    readonly massKg: number | null;
    /** In the piece frame, when density was given. */
    readonly mass?: IAutoMovieRigMass;
  }

  /** A cut in the local face of a wall, shared by all poses of its building. */
  export interface IWallRelease {
    /** Qualified building id and boundary name within its layer. */
    readonly layer: string;
    readonly boundary: string;
    /** Face coordinates in metres. */
    readonly outline: readonly IAutoMovieVector2[];
    /** Kilograms transferred to the body, or null without a declared density. */
    readonly massKg: number | null;
    /** In the piece frame, when density was given. */
    readonly mass?: IAutoMovieRigMass;
    /** Qualified spaces on the two sides. Null on the outside. */
    readonly from: string;
    readonly to: string | null;
    /** Clear floor crossings in metres, by centre along the wall. A raised opening has none. */
    readonly crossings: readonly { readonly center: number; readonly width: number; readonly height: number }[];
  }
}
