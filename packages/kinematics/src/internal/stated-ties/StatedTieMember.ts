import type { IAutoMovieResolvedCoordinateUse } from "@automovie/interface";

/** One value between which a stated tie holds. */
export type StatedTieMember =
  | {
      /** A coordinate, or all of a share. */
      readonly type: "coordinate";
      readonly use: IAutoMovieResolvedCoordinateUse;
    }
  | {
      /** A direction between the two frames of a relation. */
      readonly type: "direction";
      /** Number of the relation. */
      readonly relation: number;
      /** The direction, 0 to 5 in the order of `DIRECTION_NAMES`. */
      readonly direction: number;
    };
