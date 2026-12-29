import type { IAutoMovieVector2 } from "@automovie/interface";

/** One circular or elliptic arc segment in a keyed 2D chain. */
export interface IKeyedSegmentArc {
  readonly type: "arc";
  /** Authored identifier unique within the chain. */
  readonly key: string;
  /** Ellipse centre in metres. */
  readonly center: IAutoMovieVector2;
  /** Positive semi-axes along X and Y in metres. */
  readonly radii: IAutoMovieVector2;
  /** Start angle in degrees counterclockwise from +X. */
  readonly from: number;
  /** End angle in degrees counterclockwise from +X. */
  readonly to: number;
  /** Optional positive subdivision count along the arc. */
  readonly segments?: number;
  /** Optional rounding radius at the corner leaving this segment, metres. */
  readonly round?: number;
}
