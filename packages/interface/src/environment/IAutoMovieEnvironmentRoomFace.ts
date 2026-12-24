import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieModelMaterial } from "../model/declaration/AutoMovieModelMaterial";

/**
 * One flat face that closes a room of a building: its floor, its ceiling, or one
 * straight wall, on the side that looks into the room.
 *
 * The faces of a room meet one another and leave no gap, whatever its plan. What
 * stands in the room is not among them.
 */
export interface IAutoMovieEnvironmentRoomFace {
  /** The id of the wall, or of the slab's element, in the building's record. */
  readonly id: string;

  /** What it closes the room as. */
  readonly kind: "wall" | "floor" | "ceiling";

  /**
   * The corners in world metres, against the clock as seen from inside the room.
   * They lie in one plane.
   */
  readonly outline: readonly IAutoMovieVector3[];

  /**
   * Places inside the outline where the face is not, in world metres and with the
   * clock: the foot of a pillar that the room's plan leaves out.
   */
  readonly holes: readonly (readonly IAutoMovieVector3[])[];

  /** The unit direction into the room. */
  readonly normal: IAutoMovieVector3;

  /** What it is finished in, or null where that is not known. */
  readonly material: AutoMovieModelMaterial | null;

  /**
   * The space on the other side of a wall, or null for the outdoors, a floor and
   * a ceiling.
   */
  readonly behind: string | null;

  /**
   * The doors, windows, passages and stair wells in it. They lie in the outline,
   * apart from one another, and take the place of the face's own material there.
   */
  readonly openings: readonly IAutoMovieEnvironmentRoomFace.IOpening[];
}

export namespace IAutoMovieEnvironmentRoomFace {
  /** An opening through a face. */
  export interface IOpening {
    /** The id of the opening, or of the stair's connector, in the building's record. */
    readonly id: string;

    /** The corners in world metres, in the plane and the order of the face's own. */
    readonly outline: readonly IAutoMovieVector3[];

    /** The space it leads to, or null for the outdoors. */
    readonly to: string | null;

    /** The placement of the model that fills it, or null where it is empty. */
    readonly placement: string | null;

    /**
     * What the model that fills it shows to the room, by material. Empty where
     * nothing fills it.
     *
     * The areas are those of the model as it stands in the environment, so a leaf
     * that is open adds little. Where they add up to less than the opening, the rest
     * of it is open.
     */
    readonly fill: readonly IFill[];
  }

  /** The parts of one material in an opening. */
  export interface IFill {
    /** The material, or null where it is not known. */
    readonly material: AutoMovieModelMaterial | null;

    /**
     * Square metres seen square to the wall. Each part counts as if no other stood
     * before it.
     */
    readonly area: number;
  }
}
