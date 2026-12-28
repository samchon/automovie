import type {
  IAutoMovieEnvironmentOpening,
  IAutoMovieEnvironmentSpan,
  IAutoMovieEnvironmentWallReference,
  IAutoMovieVector2,
} from "@automovie/interface";

import { declareRoomOpening } from "../internal/primitives/declareRoomOpening";

/** Openings of a storey, declared by the wall that each one cuts. */
export namespace AutoMovieEnvironmentOpening {
  /** The wall, the position and the shape of a bare opening between two rooms. */
  export interface IBetweenRooms {
    /**
     * Name of the opening, unique among the storey's rooms and openings. The
     * building publishes it as `<level>/<id>`.
     */
    readonly id: string;

    /** What the building's record calls it, such as `passage` or `hatch`. */
    readonly kind: string;

    /** Room behind the opening, whose floor the frame's `+Z` leaves. */
    readonly from: string;

    /** Room ahead of it, toward which the frame's `+Z` points. */
    readonly to: string;

    /**
     * Two points on the building's plan that choose one wall, or the ends of one
     * chain of walls. Needed only where the rooms share more than one straight wall.
     */
    readonly edge?: IAutoMovieEnvironmentWallReference.IEdge;

    /**
     * Position along the wall, from left to right for a person who stands in
     * `from` and faces it. The middle when absent.
     */
    readonly along?: IAutoMovieEnvironmentSpan;

    /**
     * Height of its foot above the finished floor, meters. 0 when absent, which
     * lets the opening join the two floors.
     *
     * @minimum 0
     */
    readonly sill?: number;

    /**
     * Width along the wall, meters.
     *
     * @exclusiveMinimum 0
     */
    readonly width: number;

    /**
     * Height above the sill, meters.
     *
     * @exclusiveMinimum 0
     */
    readonly height: number;

    /**
     * Corners of the cut in the face of the wall, meters: `x` from the middle of
     * the opening and `y` up from its foot. The rectangle of `width` and `height`
     * when absent.
     *
     * @minItems 3
     */
    readonly outline?: readonly IAutoMovieVector2[];
  }

  /**
   * Declare a bare opening between two rooms.
   *
   * Put it among the `openings` of the storey that holds both rooms. Nothing
   * fills it. The compiler finds the wall, cuts it and reports an opening that
   * has no wall or exceeds it, so every value passes through as it is stated.
   */
  export function betweenRooms(
    props: IBetweenRooms,
  ): IAutoMovieEnvironmentOpening {
    return declareRoomOpening(props);
  }
}
