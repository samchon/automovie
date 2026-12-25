import type { IAutoMovieHeightRule } from "../geometry/surface/IAutoMovieHeightRule";
import type { IAutoMovieEnvironmentPlanPoint } from "./declaration/IAutoMovieEnvironmentPlanPoint";

/** Exact bounded ground. O3DE TerrainSystemTest.cpp:362–414 samples off the display lattice. */
export interface IAutoMovieEnvironmentGroundGeometry {
  /** Ground participates in collision without a display mesh. */
  readonly kind: "ground";

  /** Layer selected by the ground reader. */
  readonly spaceId: string;

  /** Supporting patch within the layer. */
  readonly surfaceId: string;

  /** Content identity of the rule and its domain. */
  readonly key: string;

  /** Evaluated in world metres. The shape frame is identity. */
  readonly rule: IAutoMovieHeightRule;

  /** World XZ boundary in metres. */
  readonly boundary: readonly IAutoMovieEnvironmentPlanPoint[];

  /** Excluded interiors in world XZ metres. */
  readonly holes: readonly (readonly IAutoMovieEnvironmentPlanPoint[])[];

  /**
   * Metres that it is solid straight down from its face, 0 for a face alone, whose
   * body is a solid of its own. Absent, it is solid without end, as the earth is.
   */
  readonly depth?: number;

  /**
   * The one way over this ground, a direction in world XZ of any length above 0.
   * A route with a contact here goes at most a quarter turn off it. Absent, every
   * way is open.
   */
  readonly onward?: IAutoMovieEnvironmentPlanPoint;
}
