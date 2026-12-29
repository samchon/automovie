import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { IBodyCurves } from "./IBodyCurves";
import type { ICurveTrack } from "./ICurveTrack";

/** One body whose links are asked over an interval. */
export interface ITravelBody {
  /** Its rig. */
  readonly rig: IAutoMovieResolvedRig;

  /** Its curves while one thing holds it. */
  readonly curves: IBodyCurves;

  /** Number of its root in the list of all links. */
  readonly first: number;

  /** The track of the root's place. */
  readonly place: ICurveTrack;

  /** The track of the root's attitude. */
  readonly attitude: ICurveTrack;

  /** The track of each coordinate, or `null` where it has no curve or moves no link. */
  readonly coordinates: readonly (ICurveTrack | null)[];

  /** The tracks in the world of each link that came off, by its number. */
  readonly parted: ReadonlyMap<number, Pick<ITravelBody, "place" | "attitude">>;

  /**
   * Optional exact ancestor-closure link indices when only a subset of links is queried.
   * Absent means all links of the body are active.
   */
  readonly closure?: readonly number[];

  /** Optional queried leaf/target links passed to `placeBody` for selective sweeping. */
  readonly sweepLinks?: Int32Array;

  /** Optional coordinate indices belonging to `closure` links for selective curve reading. */
  readonly activeCoords?: Int32Array;
}
