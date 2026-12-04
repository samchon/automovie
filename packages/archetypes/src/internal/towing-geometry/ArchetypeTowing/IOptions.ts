import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILevelOptions } from "./ILevelOptions";
import type { ISingleAxleOptions } from "./ISingleAxleOptions";
import type { ITerrainOptions } from "./ITerrainOptions";
import type { IFixedGroundOptions } from "./IFixedGroundOptions";
import type { Support } from "./Support";

/**
 * The support options of a towed ride: an optional explicit axle, plus one
 * support mode. Each mode admits only the fields it reads, and an optional
 * `type` names it.
 *
 * - `level`: no producer support. The coupling height never changes.
 * - `singleAxle`: one axle; the body pitches to keep the coupling on the hitch
 *   over the trajectory's ground.
 * - `terrain`: one axle over the ground that `ground` reads.
 * - `fixedGround`: two axles that both stay on the ground, with an optional
 *   drawbar hinge.
 * - An untagged producer support, whose own `kind` selects `singleAxle` or
 *   `fixedGround`.
 */
export type IOptions<Id extends string> = IAxleOptions &
  (
    | ILevelOptions<Id>
    | ISingleAxleOptions
    | ITerrainOptions
    | IFixedGroundOptions<Id>
    | IDeclaredDatumOptions<Id>
  );

/** The axle field every support mode admits. */
interface IAxleOptions {
  /**
   * The rear wheel centre in the trailer's model space, metres. When
   * `support` is also given, the two must agree. Defaults to the model's
   * origin.
   */
  axle?: IAutoMovieVector3;
}

/**
 * A producer's support given untagged, as the producer's towing geometry
 * returns it. Its own `kind` selects the `singleAxle` or `fixedGround` mode,
 * so it admits no separate front axle or authored ground.
 */
interface IDeclaredDatumOptions<Id extends string> {
  /** Not admitted: the support's `kind` selects the mode. */
  type?: never;

  /** Not admitted: a two-axle support declares its own front axle. */
  front?: never;

  /** The producer's declared support. */
  support: Support<Id>;

  /** Not admitted in this mode. */
  ground?: never;
}
