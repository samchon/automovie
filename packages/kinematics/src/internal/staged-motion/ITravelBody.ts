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
}
