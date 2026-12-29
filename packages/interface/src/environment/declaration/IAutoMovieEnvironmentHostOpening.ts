import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector2 } from "../../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieWorldBounds } from "../../production/scene/IAutoMovieWorldBounds";
import type { IAutoMovieEnvironmentOpeningFill } from "./IAutoMovieEnvironmentOpeningFill";

/**
 * Declaration of one opening cut through solid host matter joining two regions
 * (or one region and the exterior).
 */
export interface IAutoMovieEnvironmentHostOpening {
  /** Opening identifier unique within its owner. */
  readonly id: string;

  /** Opening kind label for records and queries. */
  readonly kind: string;

  /**
   * Identifier of the declared solid to cut. For a building slab use
   * `<entry>/<level>/<room>/floor` or `<entry>/<level>/<room>/ceiling`.
   * Each name selects all remaining pieces of one slab after earlier cuts.
   * A cut in a floor does not remove the ceiling below it. Omit for an inline host.
   */
  readonly hostId?: string;

  /** Optional inline host solid geometry cut by this opening. */
  readonly host?: IAutoMovieEnvironmentHostOpening.IHost;

  /** Source region path joined by this opening, or `null` for the exterior. */
  readonly from: readonly [string, ...string[]] | null;

  /** Destination region path joined by this opening, or `null` for the exterior. */
  readonly to: readonly [string, ...string[]] | null;

  /** Opening fill reusing the opening fill contract. */
  readonly fill: IAutoMovieEnvironmentOpeningFill;

  /** Optional 2D cut ring in the host's local XY plane; defaults to the fill's rectangle. */
  readonly outline?: readonly IAutoMovieVector2[];

  /** Optional cut depth in metres; defaults to the host's full thickness. */
  readonly cutDepth?: number;

  /** When true, the opening admits sight without providing a walkable passage. */
  readonly sightOnly?: boolean;
}

export namespace IAutoMovieEnvironmentHostOpening {
  /** One solid host body that an opening may cut through along its local `+Z` normal. */
  export interface IHost {
    /** Geometric form of the host solid. */
    readonly type: "wall" | "slab" | "vault" | "tube" | "hillside";

    /** Local-to-world frame whose `+Z` axis is the outward cut-through normal. */
    readonly frame: IAutoMovieRigidTransform;

    /** Thickness along local `Z` that a through cut traverses, in metres. */
    readonly thickness: number;

    /** Optional 2D outline of the host in its local XY plane, in metres. */
    readonly outline?: readonly IAutoMovieVector2[];

    /** Optional curvature radius in metres for a curved host surface. */
    readonly radius?: number;

    /** Optional world-space bounding box for spatial pruning. */
    readonly bounds?: IAutoMovieWorldBounds;
  }
}
