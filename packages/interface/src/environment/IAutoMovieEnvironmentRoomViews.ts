import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieViewpointChoice } from "../geometry/ray/IAutoMovieViewpointChoice";

/**
 * Views that together read the faces of one room, and what they leave out.
 *
 * They follow from the plan of the room and from what stands in it, so a corridor
 * gets other views than a hall. The openings of a face need no view.
 */
export interface IAutoMovieEnvironmentRoomViews {
  /** Views in world metres in the order of their choice, without the given ones. */
  readonly views: readonly IAutoMovieViewpointChoice.IChosen[];

  /** Whole area of the faces outside of their openings, square metres. */
  readonly area: number;

  /** Area read by the given and the chosen views, square metres. */
  readonly read: number;

  /** Places that no view reads, such as the wall behind a wardrobe. */
  readonly unread: readonly IAutoMovieEnvironmentRoomViews.IUnread[];
}

export namespace IAutoMovieEnvironmentRoomViews {
  /**
   * What counts as reading a face, and where a viewer can stand. An eye always
   * stands inside the room.
   */
  export interface ILimits extends Omit<
    IAutoMovieViewpointChoice.IInput,
    "mesh" | "triangles"
  > {}

  /** A place on a face that no tried eye reads. */
  export interface IUnread {
    /** The id of the face. */
    readonly face: string;

    /** The tested point in world metres. */
    readonly point: IAutoMovieVector3;

    /** Area this point stands for, square metres. */
    readonly area: number;
  }
}
