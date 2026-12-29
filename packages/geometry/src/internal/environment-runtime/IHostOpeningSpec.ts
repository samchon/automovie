import type {
  IAutoMovieEnvironmentOpeningFill,
  IAutoMovieVector2,
} from "@automovie/interface";

/** Declaration of one opening cut through a generalized host matter joining two regions (#8828). */
export interface IHostOpeningSpec {
  /** Opening identifier. */
  readonly id: string;
  /** Kind label such as `"hatch"`, `"skylight"`, `"window"` or `"gate"`. */
  readonly kind: string;
  /** Identifier of the target `IHostMatter` to cut. */
  readonly hostId: string;
  /** Source region path joined by this opening, or `null` for outdoors. */
  readonly from: readonly [string, ...string[]] | null;
  /** Destination region path joined by this opening, or `null` for outdoors. */
  readonly to: readonly [string, ...string[]] | null;
  /** Opening fill reusing the wall-opening fill contract. */
  readonly fill: IAutoMovieEnvironmentOpeningFill;
  /** Optional 2D cut ring in the host's local XY plane (defaults to fill bounding rectangle). */
  readonly outline?: readonly IAutoMovieVector2[];
  /** Optional cut depth in metres; defaults to `host.thickness` (full through cut). */
  readonly cutDepth?: number;
  /** When true, the opening admits sight without providing a walkable passage (e.g. a window). */
  readonly sightOnly?: boolean;
}
