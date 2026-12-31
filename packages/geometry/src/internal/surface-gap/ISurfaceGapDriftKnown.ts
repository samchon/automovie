import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISurfaceGapBend } from "./ISurfaceGapBend";
import type { ISurfaceGapDriftRow } from "./ISurfaceGapDriftRow";

/** The place of touch moves smoothly over both surfaces. */
export interface ISurfaceGapDriftKnown {
  /** The variant. */
  readonly type: "known";
  /** Curvature of A and that of B at their nearest places. */
  readonly bends: readonly [ISurfaceGapBend, ISurfaceGapBend];
  /** Velocity at which the place travels over A, along two directions square to each other. */
  readonly overA: readonly [ISurfaceGapDriftRow, ISurfaceGapDriftRow];
  /** The same over B. */
  readonly overB: readonly [ISurfaceGapDriftRow, ISurfaceGapDriftRow];
  /**
   * Half extents in world axes, metres, of a length or an area that both surfaces share, and none
   * for a single place.
   *
   * The rates hold while the surfaces stay on each other there, so while `(ω × n) · extent` is 0 for each.
   * Otherwise its size is the speed at which one end opens, and the place goes to the other end at once.
   */
  readonly extents: readonly IAutoMovieVector3[];
  /**
   * Whether the shared length lies between two edges alongside each other. Then the rates
   * also need `ω · n` to be 0, because edges that cross meet in one place.
   */
  readonly crossed: boolean;
  /**
   * Metres a second by which a velocity may be off at most: `linear` for each metre a second of
   * `v` and `angular` for each radian a second of `ω`.
   */
  readonly error: {
    readonly linear: number;
    /** Metres. */
    readonly angular: number;
  };
}
