import type { AutoMovieCompilerKey } from "../compiler";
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
  readonly key: AutoMovieCompilerKey;

  /** Evaluated in world metres. The shape frame is identity. */
  readonly rule: IAutoMovieHeightRule;

  /** World XZ boundary in metres. */
  readonly boundary: readonly IAutoMovieEnvironmentPlanPoint[];

  /** Excluded interiors in world XZ metres. */
  readonly holes: readonly (readonly IAutoMovieEnvironmentPlanPoint[])[];
}
