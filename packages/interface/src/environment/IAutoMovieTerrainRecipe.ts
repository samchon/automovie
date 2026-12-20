import type { IAutoMovieEnvironmentFinish } from "./declaration/IAutoMovieEnvironmentFinish";
import type { IAutoMovieEnvironmentPlanting } from "./declaration/IAutoMovieEnvironmentPlanting";
import type { IAutoMovieTerrainRecipeAnchorPoint } from "./IAutoMovieTerrainRecipeAnchorPoint";
import type { IAutoMovieTerrainRecipeLocalHeight } from "./IAutoMovieTerrainRecipeLocalHeight";
import type { IAutoMovieTerrainRecipeLocalPoint } from "./IAutoMovieTerrainRecipeLocalPoint";
import type { IAutoMovieTerrainRecipeReliefLevel } from "./IAutoMovieTerrainRecipeReliefLevel";
import type { IAutoMovieTerrainRecipeReliefNoise } from "./IAutoMovieTerrainRecipeReliefNoise";
import type { IAutoMovieTerrainRecipeReliefPlane } from "./IAutoMovieTerrainRecipeReliefPlane";
import type { IAutoMovieTerrainRecipeReliefRolling } from "./IAutoMovieTerrainRecipeReliefRolling";

/** One world-aligned terrain parcel with shared grading, support and appearance. */
export interface IAutoMovieTerrainRecipe {
  /**
   * Width along positive X and depth along positive Z in metres from the terrain
   * origin. Both are strictly positive.
   */
  size: IAutoMovieTerrainRecipe.ISize;

  /** Base relief, defaulting to level at the terrain origin's height. */
  relief?: IAutoMovieTerrainRecipe.IRelief;

  /** Ground sRGB swatch. Omit for the recipe's earth colour. */
  color?: IAutoMovieEnvironmentFinish["color"];

  /**
   * Strictly interior, disjoint void rings. The parcel contributes neither
   * surface nor support inside a void.
   */
  holes?: readonly (readonly IAutoMovieTerrainRecipe.IXzPoint[])[];

  /**
   * Maximum ground-to-triangle vertical error in metres for sampled ground. The
   * default is 0.01.
   */
  meshTolerance?: number;

  /** Named leveled areas, keyed by stable identifiers. */
  pads?: Readonly<Record<string, IAutoMovieTerrainRecipe.IPad>>;

  /** Named route corridors, keyed by stable identifiers. */
  paths?: Readonly<Record<string, IAutoMovieTerrainRecipe.IPath>>;

  /**
   * Named opaque material inlays. Their interiors are disjoint and the ground
   * remains walkable across their rims.
   */
  regions?: Readonly<Record<string, IAutoMovieTerrainRecipe.IRegion>>;

  /**
   * Named still water features supplying level visible surfaces without walking
   * support.
   */
  water?: Readonly<Record<string, IAutoMovieTerrainRecipe.IWater>>;

  /**
   * Named tree populations of a stated count. They keep clear of pads, paths,
   * holes and water.
   */
  trees?: Readonly<Record<string, IAutoMovieTerrainRecipe.ITrees>>;

  /**
   * Named woods planted over an outline, keyed by stable identifiers. Only the
   * trees whose trunks would reach a pad, path, hole or water are left out, so a
   * trail may cross a wood.
   */
  woods?: Readonly<Record<string, IAutoMovieTerrainRecipe.IWoods>>;

  /**
   * Named local points at which to place another item's frame on the finished
   * walkable ground.
   */
  amenities?: Readonly<Record<string, IAutoMovieTerrainRecipe.IXzPoint>>;
}

/**
 * Dimensions, heights, relief and features of a terrain recipe, in
 * terrain-local metres.
 */
export namespace IAutoMovieTerrainRecipe {
  /** Positive parcel dimensions along world X and Z, in metres. */
  export interface ISize {
    /** Width along positive X. */
    readonly width: number;
    /** Depth along positive Z. */
    readonly depth: number;
  }

  /** Rise per metre along each positive plan axis. */
  export interface ISlope {
    /** Vertical rise per horizontal metre along positive X. */
    readonly risePerX: number;
    /** Vertical rise per horizontal metre along positive Z. */
    readonly risePerZ: number;
  }

  /**
   * Local X and Z in metres before the terrain's translation to world
   * coordinates.
   */
  export interface IXzPoint {
    /** Local coordinate along positive X. */
    readonly x: number;
    /** Local coordinate along positive Z. */
    readonly z: number;
  }

  /**
   * A level as a terrain-local offset in metres, either bare or tagged, or as a
   * named frame's world Y.
   */
  export type Height =
    | number
    | IAutoMovieTerrainRecipeLocalHeight
    | IAutoMovieTerrainRecipeAnchorPoint;

  /** A path vertex as a terrain-local plan point or a named frame's position. */
  export type IPathPoint =
    | IAutoMovieTerrainRecipeLocalPoint
    | IAutoMovieTerrainRecipeAnchorPoint;

  /** The base height function before localized grade constraints. */
  export type IRelief =
    | IAutoMovieTerrainRecipeReliefLevel
    | IAutoMovieTerrainRecipeReliefPlane
    | IAutoMovieTerrainRecipeReliefRolling
    | IAutoMovieTerrainRecipeReliefNoise;

  /** A hard level area with a graded exterior shoulder. */
  export interface IPad {
    /**
     * Simple local XZ outline about the terrain origin or the named frame. The
     * first vertex is not repeated at the end.
     */
    outline: readonly IXzPoint[];
    /** Optional environment-relative frame placing and turning the pad in plan. */
    at?: IAutoMovieTerrainRecipeAnchorPoint["anchor"];
    /**
     * Plateau level as a terrain-local metre offset or an anchor's world Y.
     * Defaults to the placement frame's Y.
     */
    height?: Height;
    /**
     * Grading shoulder width in metres. Its inner half stays level and the
     * ground returns beyond it. Defaults to one metre.
     */
    shoulder?: number;
    /**
     * Rise or fall per horizontal metre of the ground that returns beyond the
     * shoulder. The default is 0.5, one in two.
     *
     * @exclusiveMinimum 0
     */
    slope?: number;
    /**
     * Cut the level footprint out of the terrain when a structure supplies the
     * floor there.
     */
    cut?: boolean;
  }

  /** A corridor graded along an ordered polyline. */
  export interface IPath {
    /**
     * At least two successive distinct local plan points or
     * environment-relative named anchors.
     *
     * @minItems 2
     */
    points: readonly IPathPoint[];
    /**
     * Full supported corridor width in metres, strictly positive. A terminal
     * cross-section may meet an adjacent landing.
     *
     * @exclusiveMinimum 0
     */
    width: number;
    /**
     * Side grading shoulder in metres, defaulting to half the width. Its inner
     * half stays level and the ground returns beyond it.
     */
    shoulder?: number;
    /**
     * Rise or fall per horizontal metre of the ground that returns beyond the
     * shoulder. The default is 0.5, one in two. A path climbs less steeply.
     *
     * @exclusiveMinimum 0
     */
    slope?: number;
    /**
     * Maximum absolute rise per horizontal metre along the centerline. Omission
     * leaves only the limit of `slope`.
     *
     * @minimum 0
     */
    maxSlope?: number;
  }

  /** An opaque inlay sharing the surrounding terrain's height. */
  export interface IRegion {
    /**
     * Strictly interior local XZ outline. The adjoining parcel uses this same
     * ring.
     */
    outline: readonly IXzPoint[];
    /** Opaque sRGB swatch for the inlay. */
    color: IAutoMovieEnvironmentFinish["color"];
  }

  /** A still, bounded water feature with a level shore. */
  export interface IWater {
    /** Strictly interior local XZ outline. */
    outline: readonly IXzPoint[];
    /** Water level in metres above the terrain origin. */
    height: number;
    /** Water sRGB swatch. Omit for the recipe's muted blue. */
    color?: IAutoMovieEnvironmentFinish["color"];
    /**
     * Grading shoulder in metres, defaulting to one metre. Its inner half stays
     * level and the ground returns beyond it.
     */
    shoulder?: number;
    /**
     * Rise or fall per horizontal metre of the ground that returns beyond the
     * shoulder. The default is 0.5, one in two.
     *
     * @exclusiveMinimum 0
     */
    slope?: number;
  }

  /**
   * One bounded, terrain-following disk of repeated tree decoration. No two
   * trunks meet, and no trunk reaches a pad, path, hole, water or the parcel's
   * border.
   */
  export interface ITrees {
    /** Local XZ disk center. */
    center: IXzPoint;
    /**
     * Strictly positive disk radius in metres.
     *
     * @exclusiveMinimum 0
     */
    radius: number;
    /**
     * Integer count from one to 100,000. A count above what the disk holds is
     * refused with the number that fits.
     *
     * @minimum 1
     * @maximum 100000
     * @multipleOf 1
     */
    count: number;
    /**
     * Positive scale for the shared tree silhouette. The default is one.
     *
     * @exclusiveMinimum 0
     */
    scale?: number;
  }

  /**
   * A terrain-following wood planted over an outline by Poisson disk sampling.
   *
   * No two trunks stand closer than `spacing`. A site is kept inside `outline`
   * when its trunk disk lies on parcel land and reaches no pad, path, hole or
   * water. Sites, species and order are drawn from the environment seed and the
   * wood's name.
   */
  export interface IWoods {
    /**
     * Simple local XZ ring strictly inside the parcel. The first vertex is not
     * repeated at the end.
     */
    outline: readonly IXzPoint[];

    /**
     * Least trunk-to-trunk distance in metres, strictly positive.
     *
     * @exclusiveMinimum 0
     */
    spacing: number;

    /**
     * Integer number of trees from 1 to 100,000, kept as the first accepted
     * sites in seeded order. Omission plants every accepted site. A count above
     * the accepted sites is refused with the number that fit.
     *
     * @minimum 1
     * @maximum 100000
     * @multipleOf 1
     */
    count?: number;

    /**
     * Positive selection weights by species. The default is `{ whiteOak: 1 }`.
     * Each tree keeps its own trunk clear.
     */
    species?: Readonly<Partial<Record<"whiteOak" | "douglasFir", number>>>;

    /**
     * Positive scale for every tree silhouette. The default is one. It multiplies
     * each tree's own height and width.
     *
     * @exclusiveMinimum 0
     */
    scale?: number;

    /**
     * How far each tree's height and trunk may differ from its species' model,
     * as a share of the species' own bands: 1, the default, draws each tree's
     * height and trunk anywhere in those bands and turns it by its own angle; 0
     * plants every tree of a species alike, as its model stands. The crown
     * widens with the trunk, and the trunk keeps clear at its widest.
     *
     * @minimum 0
     * @maximum 1
     */
    variation?: number;

    /** A lean the wood's trees share, as before a prevailing wind; upright when absent. */
    lean?: IAutoMovieEnvironmentPlanting.ILean;
  }
}
