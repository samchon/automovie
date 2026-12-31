import type {
  IAutoMovieEnvironmentEnclosed,
  IAutoMovieRigidTransform,
  IAutoMovieVector2,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import type { IRoomFace } from "./IRoomFace";
import type { IRoomOpenSide } from "./IRoomOpenSide";

/** One compiled spatial region (building room or standalone enclosed region). */
export interface IEnvironmentRegionRecord {
  /** Qualified space identifier shared with `roomFaces`, `roomViews` and route readers. */
  readonly spaceId: string;
  /** Declaration path of this region within the environment. */
  readonly path: readonly [string, ...string[]];
  /** Optional parent region path when declared as inside another region. */
  readonly inside: readonly [string, ...string[]] | null;
  /** Zero-based declaration index breaking undeclared overlap ties in declaration order. */
  readonly declarationIndex: number;
  /** World-space axis-aligned bounding box for spatial neighbour pruning. */
  readonly bounds: IAutoMovieWorldBounds;
  /** World-space frame of this region (used for local planar containment checks). */
  readonly frame: IAutoMovieRigidTransform;
  /** Inward-facing boundary faces published to `roomFaces` and `roomViews`. */
  readonly faces: readonly IRoomFace[];
  /** Complete geometric shell for spatial queries when openings interrupt the material faces.
   * Its virtual caps are never drawn, heard or tested as sight obstructions. */
  readonly boundaryFaces?: readonly IRoomFace[];
  /** Unclosed sides listed with their open widths in metres. */
  readonly openSides: readonly IRoomOpenSide[];
  /** True when the region has no unclosed sides and encloses positive volume. */
  readonly enclosed: boolean;
  /** Enclosed volume in cubic metres (0 when open or degenerate). */
  readonly volumeCubicMeters: number;
  /** Total interior face area in square metres. */
  readonly surfaceSquareMeters: number;
  /** Optional local XZ outer ring for exact horizontal extruded containment and overlap volume. */
  readonly planOuter?: readonly IAutoMovieVector2[];
  /** Optional local XZ hole rings excluded from horizontal containment. */
  readonly planHoles?: readonly (readonly IAutoMovieVector2[])[];
  /** Optional local Y interval `[minY, maxY]` paired with `planOuter`. */
  readonly yRange?: readonly [number, number];
  /** Optional region-owned air medium and precipitation declaration (#8831). */
  readonly air?: IAutoMovieEnvironmentEnclosed.IAir;
}
