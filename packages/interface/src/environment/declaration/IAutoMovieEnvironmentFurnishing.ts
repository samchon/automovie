import type { IAutoMovieEnvironmentArea } from "./IAutoMovieEnvironmentArea";
import type { IAutoMovieEnvironmentPiece } from "./IAutoMovieEnvironmentPiece";
import type { IAutoMovieEnvironmentPieceRow } from "./IAutoMovieEnvironmentPieceRow";
import type { IAutoMovieEnvironmentRelationAt } from "./IAutoMovieEnvironmentRelationAt";
import type { IAutoMovieEnvironmentRoomSpace } from "./IAutoMovieEnvironmentRoomSpace";

/**
 * What stands in one room.
 *
 * The frame lies on the floor at the middle of the rectangle about the room. A
 * piece is measured by the box of its model at rest, its front is the model's
 * `+Z`, its left `+X`, and it takes the room as its floor. A piece that meets a
 * wall, another piece or a free space stands there all the same, and a finding
 * gives both ids and the depth; a relation that rests one piece on another is no such
 * meeting. Pieces meet where their solids do, so a stool may stand under a table and a
 * chair in the hollow of a corner desk. Those that only touch do not meet. A free space or
 * a flight holds the floor under everything. On a floor that slopes the pieces lean with it.
 *
 * Every joint and site of a piece is the anchor `<piece>/<id>`, and the piece's
 * own frame is `<piece>`.
 */
export interface IAutoMovieEnvironmentFurnishing {
  /** Discriminator. */
  type: "furnishing";

  /** The room inside its walls. */
  room: IAutoMovieEnvironmentRoomSpace;

  /** Floor that stays free, such as a door's swing. */
  keepClear?: readonly (IAutoMovieEnvironmentArea | IAutoMovieEnvironmentFurnishing.IThreshold)[];

  /** The pieces, in any order. */
  pieces?: readonly IAutoMovieEnvironmentPiece[];

  /**
   * Names of unfilled optional pieces. Omission or an empty list means none.
   *
   * After applying overrides, omit each piece that depends on an absent one
   * through `piece`, `beside.across` or `outline.of`, directly or indirectly.
   * A declared piece takes precedence over a conflicting absence and the
   * compiler reports the conflict. Other unknown references and cycles remain
   * errors. Row members have their own names and do not use this list.
   */
  absent?: readonly string[];

  /** Groups that stand many times, laid after every piece has its place. */
  rows?: readonly IAutoMovieEnvironmentPieceRow[];

  /**
   * Places that replace what a piece's relation or its group gives it, keyed by
   * the piece's name: a piece's id, or a group's piece as named in
   * {@link IAutoMovieEnvironmentPieceRow}. A group's piece stands before the
   * groups are laid, so they pass over it, and whatever lies `on` it goes with
   * it. A name of no piece moves nothing, and a finding gives every name there is,
   * the pieces first and then each group's pieces in order.
   */
  overrides?: Readonly<Record<string, IAutoMovieEnvironmentRelationAt>>;
}

export namespace IAutoMovieEnvironmentFurnishing {
  /** Floor to reserve across an opening's clear width, measured from its centre plane. */
  export interface IThreshold {
    /** Name unique among the reserved areas. */
    readonly id: string;
    /** Literal path of a level opening in the same layout. */
    readonly threshold: readonly [building: string, level: string, opening: string];
    /** Reserve toward the named side of the opening's wall. */
    readonly side: "from" | "to";
    /** Positive distance in metres normal to the opening. */
    readonly depth: number;
    /** A threshold supplies its own outline. */
    readonly outline?: never;
  }
}
