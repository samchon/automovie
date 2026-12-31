import type {
  IAutoMovieEnvironmentWater,
  IAutoMovieMedium,
  IAutoMovieRigidTransform,
  IAutoMovieVector2,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

/** One compiled water body shared by ground, route wading, physics buoyancy, and underwater camera media (#8829). */
export interface ICompiledWaterBody {
  /** Qualified water identifier (`<entry>/water/<id>` or declared id). */
  readonly id: string;
  /** Declaration path of the water body inside the environment. */
  readonly path: readonly [string, ...string[]];
  /** World-space frame of the owning parcel or leaning/moving place. */
  readonly frame: IAutoMovieRigidTransform;
  /** World-space anchor holding the still horizontal water plane square to gravity. */
  readonly levelAnchor: IAutoMovieVector3;
  /** Rest surface elevation in world Y at the level anchor, metres. */
  readonly restLevel: number;
  /** Constant bed depth below rest level, metres, or `null` when bed is supplied externally. */
  readonly bedDepth: number | null;
  /** Optional enclosing region spaceId that bounds this water at its walls. */
  readonly regionSpaceId: string | null;
  /** True for an unbounded sea extending beyond any parcel outline. */
  readonly unbounded: boolean;
  /** Optional local XZ outer ring bounding finite terrain water. */
  readonly outline?: readonly IAutoMovieVector2[];
  /** Islands in the same local plan as the outer ring. */
  readonly holes?: readonly (readonly IAutoMovieVector2[])[];
  /** World-space bounds of the water body (infinite XZ when unbounded). */
  readonly bounds: IAutoMovieWorldBounds;
  /** Optional wave law prepared once for all readers. */
  readonly waves?: IAutoMovieEnvironmentWater["waves"];
  /** Optional steady current velocity in the water's local frame, m/s. */
  readonly flow?: IAutoMovieVector3;
  /** Optional underwater participating medium applied to cameras below surface. */
  readonly medium?: IAutoMovieMedium;
}
