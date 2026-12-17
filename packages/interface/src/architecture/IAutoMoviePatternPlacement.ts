import type { IAutoMoviePlanarRegion } from "../geometry/primitive/IAutoMoviePlanarRegion";
import type { IAutoMoviePatternCandidate } from "./IAutoMoviePatternCandidate";
import type { IAutoMoviePatternPoint } from "./IAutoMoviePatternPoint";

/**
 * One laid module occurrence: the identity geometry, finish, and take-off
 * share.
 *
 * Produced by `AutoMovieCoreSurfaceMaterial.generateAutoMovieSurfacePattern`.
 * The module rectangle is clipped to its zone region; a candidate whose clipped
 * area, or whose area after exclusions, is at most `1e-12` m² is absent rather
 * than recorded with zero area. `variant` depends only on the pattern seed, the
 * variant count and `id`, so it does not change when other pieces are added or
 * reordered.
 */
export interface IAutoMoviePatternPlacement {
  /** Occurrence identity, `"<zone>/<module>"`. */
  id: string;

  /** The zone that laid it. */
  zone: string;

  /** The generator's own module id inside that zone. */
  module: string;

  /** Surface material id inherited from the zone, or `null`. */
  material: string | null;

  /** Module centre in face-local metres, as generated. */
  center: IAutoMoviePatternPoint;

  /** Module footprint in metres, as generated. */
  size: IAutoMoviePatternCandidate.ISize;

  /** In-plane module rotation in degrees. */
  rotationDeg: number;

  /** Grain direction in degrees, read modulo 180. */
  grainDeg: number;

  /** Whether the piece is laid face-flipped, its own U axis reversed. */
  mirror: boolean;

  /** Surviving area in square metres: the region clip minus excluded area. */
  area: number;

  /**
   * Surviving fraction of the module's own area, within `(0, 1]` up to
   * floating-point rounding of the clipped area.
   */
  coverage: number;

  /**
   * What reduced the module: `boundary` when the region clip lost area,
   * `exclusion` when an exclusion did, `both`, or `none`.
   */
  cut: "none" | "boundary" | "exclusion" | "both";

  /** Seeded variant index within `[0, variants)`. */
  variant: number;

  /**
   * The module clipped to its zone region, counter-clockwise.
   *
   * This, and not the module rectangle, is what a joint is measured between,
   * because a joint is read on the surface rather than on the drawing.
   */
  outline: IAutoMoviePatternPoint[];

  /**
   * What is left of {@link outline} after the exclusions, at least one region.
   *
   * Their x and y are the face's u and v. An exclusion can open a hole, notch
   * the outline or part it, so build the laid piece from these regions. Corners
   * an exclusion's edge cuts lie within 2e-7 of the module's larger side of
   * their exact place.
   *
   * @minItems 1
   */
  pieces: IAutoMoviePlanarRegion[];

  /**
   * Square metres an exclusion took out of the area {@link outline} draws. Zero
   * means no exclusion reached the piece.
   */
  punchedArea: number;
}
