import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector2 } from "../../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMedium } from "../../scene/IAutoMovieMedium";
import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";
import type { IAutoMovieEnvironmentHostOpening } from "./IAutoMovieEnvironmentHostOpening";
import type { IAutoMovieEnvironmentOutline } from "./IAutoMovieEnvironmentOutline";

/**
 * A standalone enclosed or partially open spatial region defined by an extruded
 * prism, a swept section, or both joined where they meet.
 */
export interface IAutoMovieEnvironmentEnclosed {
  /** Discriminator. */
  readonly type: "enclosed";

  /** Optional extruded prism geometry. */
  readonly extrude?: IAutoMovieEnvironmentEnclosed.IExtrude;

  /** Optional 2D section swept along a 3D path, joined with `extrude` where they meet. */
  readonly sweep?: IAutoMovieEnvironmentEnclosed.ISweep;

  /** Optional parent region path when declared as inside another region. */
  readonly inside?: readonly [string, ...string[]];

  /** Optional side overrides, open sides, or moving closing boundaries. */
  readonly sides?: readonly IAutoMovieEnvironmentEnclosed.ISide[];

  /** Optional named sites declared inside the region. */
  readonly sites?: readonly IAutoMovieEnvironmentEnclosed.ISite[];

  /** Optional openings cut through the region's bounding matter. */
  readonly openings?: readonly IAutoMovieEnvironmentHostOpening[];

  /** Optional local-to-world frame override; defaults to the entry frame. */
  readonly frame?: IAutoMovieRigidTransform;

  /**
   * Optional region-bounded air medium and falling precipitation rules ending
   * at walls and kept out of covered interiors (#8831).
   */
  readonly air?: IAutoMovieEnvironmentEnclosed.IAir;

  /**
   * Optional surface roughness bands applied to the region's floor or wall
   * boundaries (#8838).
   */
  readonly roughness?: IAutoMovieEnvironmentEnclosed.IRoughness;
}

export namespace IAutoMovieEnvironmentEnclosed {
  /** Extruded prism volume with optional surface finishes. */
  export interface IExtrude {
    readonly outline: IAutoMovieEnvironmentOutline;
    readonly base?: number;
    readonly height: number;
    readonly openTop?: boolean;
    readonly floor?: IAutoMovieEnvironmentFinish;
    readonly ceiling?: IAutoMovieEnvironmentFinish;
    readonly wall?: IAutoMovieEnvironmentFinish;
  }

  /** Section swept along a 3D path. */
  export interface ISweep {
    readonly path: readonly IAutoMovieVector3[];
    readonly section: readonly IAutoMovieVector2[];
    readonly closed?: boolean;
    readonly finish?: IAutoMovieEnvironmentFinish;
  }

  /** Moving boundary closure span interpolated linearly from `start` to `end` by `fraction`. */
  export interface ITravel {
    readonly start: number;
    readonly end: number;
    readonly fraction: number;
  }

  /** Explicit side override, open side width, or moving closing part. */
  export interface ISide {
    readonly id: string;
    readonly edgeIndex?: number;
    readonly part?: readonly [string, ...string[]];
    readonly outline?: readonly IAutoMovieVector3[];
    readonly normal?: IAutoMovieVector3;
    readonly openWidth?: number;
    readonly travel?: ITravel;
    readonly finish?: IAutoMovieEnvironmentFinish;
  }

  /** Named site declared inside an enclosed region. */
  export interface ISite {
    readonly id: string;
    readonly outline: IAutoMovieEnvironmentOutline;
    readonly height?: number;
    readonly finish?: IAutoMovieEnvironmentFinish;
  }

  /** Region-owned air medium and precipitation bounded by region walls (#8831). */
  export interface IAir {
    /** Region medium; `null` explicitly clears an inherited enclosing medium. */
    readonly medium?: IAutoMovieMedium | null;
    /** Maximum distance in metres that this region's medium spills past an open portal. @minimum 0 */
    readonly portalReach?: number;
    /** True when overhead cover prevents precipitation from entering this region. */
    readonly covered?: boolean;
    /** Optional falling precipitation density, particle size, and fall speed. */
    readonly precipitation?: {
      /** @minimum 0 */
      readonly density: number;
      /** @exclusiveMinimum 0 */
      readonly sizeMeters: number;
      /** @exclusiveMinimum 0 */
      readonly speedMetersPerSecond: number;
    };
  }

  /** One surface displacement band parameterized by amplitude and wavelength (#8838). */
  export interface IRoughnessBand {
    /** @minimum 0 */
    readonly amplitude: number;
    /** @exclusiveMinimum 0 */
    readonly wavelength: number;
  }

  /** Surface roughness overrides for an enclosed region's floor and walls (#8838). */
  export interface IRoughness {
    readonly floor?: IRoughnessBand;
    readonly wall?: IRoughnessBand;
  }
}
