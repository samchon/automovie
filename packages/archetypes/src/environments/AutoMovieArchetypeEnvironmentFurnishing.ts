import type {
  IAutoMovieArchetypeError,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentObject,
  IAutoMovieFurnishingLayout,
  IAutoMovieFurnishingPiece,
  IAutoMoviePropSpec,
  IAutoMovieResult,
} from "@automovie/interface";

import { BEDROOM_CHEST_GAP } from "../internal/room-furnishing/BEDROOM_CHEST_GAP";
import { LIVING_ROOM_TABLE_GAP } from "../internal/room-furnishing/LIVING_ROOM_TABLE_GAP";
import { bedroomKitEnvironmentFurnishingArchetype } from "../internal/room-furnishing/bedroomKitEnvironmentFurnishingArchetype";
import { createCafeKit } from "../internal/room-furnishing/createCafeKit";
import { createEnvironmentProp } from "../internal/room-furnishing/createEnvironmentProp";
import { createFurnishedRoom } from "../internal/room-furnishing/createFurnishedRoom";
import { createGymKit } from "../internal/room-furnishing/createGymKit";
import { createKitchenKit } from "../internal/room-furnishing/createKitchenKit";
import { createOfficeKit } from "../internal/room-furnishing/createOfficeKit";
import { livingRoomKitEnvironmentFurnishingArchetype } from "../internal/room-furnishing/livingRoomKitEnvironmentFurnishingArchetype";

/** Public operations for Auto Movie Environment Furnishing. */
export namespace AutoMovieArchetypeEnvironmentFurnishing {
  /** What a kit returns: what stands in its room, or why it cannot. */
  export type Result = IAutoMovieResult<
    IAutoMovieEnvironmentFurnishing,
    IAutoMovieArchetypeError
  >;

  /** The room layout and the positive integer count of the kit's repeated group. */
  export interface ICafeKitParams extends IAutoMovieFurnishingLayout {
    /**
     * Positive integer count of dining groups. A count the room cannot hold is
     * refused by the environment with the count that fits.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly tables: number;
  }

  /** The room layout and the positive integer count of desks. */
  export interface IOfficeKitParams extends IAutoMovieFurnishingLayout {
    /**
     * Positive integer count of desk groups. A count the room cannot hold is
     * refused by the environment with the count that fits.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly desks: number;
  }

  /**
   * The default gap in metres between the wardrobe and the chest: an authored
   * layout default.
   */
  export const AUTO_MOVIE_ENVIRONMENT_FURNISHING_BEDROOM_CHEST_GAP: number =
    BEDROOM_CHEST_GAP;

  /** The room layout, the bed size and the wardrobe-to-chest gap. */
  export interface IBedroomKitParams extends IAutoMovieFurnishingLayout {
    /** The household bed size. The default is `"double"`. */
    readonly bed?: "single" | "double";

    /**
     * Gap in metres between the wardrobe's and the chest's boxes along the `+z`
     * wall. The default is
     * {@link AUTO_MOVIE_ENVIRONMENT_FURNISHING_BEDROOM_CHEST_GAP}.
     */
    readonly chestGap?: number;
  }

  /** The room layout and its ordered pieces. */
  export interface IFurnishedRoomParams extends IAutoMovieFurnishingLayout {
    /** Pieces by role, in the order they are named. */
    readonly pieces: Readonly<Record<string, IAutoMovieFurnishingPiece>>;
  }

  /** The room layout and the positive integer count of the kit's repeated group. */
  export interface IGymKitParams extends IAutoMovieFurnishingLayout {
    /**
     * Positive integer count of free-weight stations. A count the room cannot
     * hold is refused by the environment with the count that fits.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly stations: number;
  }

  /** The room layout and the number of cooks the work aisle serves. */
  export interface IKitchenKitParams extends IAutoMovieFurnishingLayout {
    /** One or two cooks, choosing the NKBA work aisle. The default is 1. */
    readonly cooks?: 1 | 2;
  }

  /**
   * The default clear floor in metres between the sofa's and the coffee table's
   * front faces: an authored layout default, not a published clearance.
   */
  export const AUTO_MOVIE_ENVIRONMENT_FURNISHING_LIVING_ROOM_TABLE_GAP: number =
    LIVING_ROOM_TABLE_GAP;

  /** The room layout and the sofa-to-table gap. */
  export interface ILivingRoomKitParams extends IAutoMovieFurnishingLayout {
    /**
     * Clear floor in metres between the sofa's and the coffee table's front
     * faces, and between the table and the armchairs. The default is
     * {@link AUTO_MOVIE_ENVIRONMENT_FURNISHING_LIVING_ROOM_TABLE_GAP}.
     */
    readonly tableGap?: number;
  }

  /**
   * Make a placeable environment prop from a model and its declared
   * affordances.
   *
   * The model's joints and sites are the prop's anchors under their own ids,
   * such as a table's `stack` site. Use `placement` to declare any support or
   * containment relation that needs validation. An imported appearance keeps the
   * model's own proxy geometry and contacts.
   *
   * @param props The model and any existing prop claims, articulation or asset
   *   reference.
   * @returns The object the environment places.
   */
  export function prop(
    props: Readonly<
      Pick<IAutoMoviePropSpec, "model" | "placement" | "modelRef"> &
        Partial<Pick<IAutoMoviePropSpec, "articulation">>
    >,
  ): IAutoMovieEnvironmentObject {
    return createEnvironmentProp(props);
  }

  /**
   * Furnish a room with a service counter and dining groups of one table and
   * two chairs.
   *
   * The room's local +Z faces customers from the service counter. The roles are
   * `counter` and, for each group, `table-1/table`, `table-1/chair-near` on +Z
   * and `table-1/chair-far` on -Z. A room anchor is `<role>/<id>` for a joint or
   * site of the piece, such as `table-1/table/stack`, the support for a cup.
   *
   * @param params The room layout and positive number of dining tables.
   * @param seed Seeds the models.
   * @returns What stands in the room.
   */
  export function cafeKit(params: ICafeKitParams, seed?: number): Result {
    return createCafeKit(params, seed);
  }

  /**
   * Furnish an office: repeated desks, each with an office chair facing it, a
   * filing cabinet on the `-x` wall and a bookcase on the `+x` wall.
   *
   * The roles are `filing`, `bookcase` and, for each desk group, `desk-1/desk`
   * and `desk-1/chair`. Each chair stands at its desk's front, turned to face
   * the desk. The filing cabinet starts at the `-x` wall's run corner and keeps
   * the forward-approach clear floor of ROOM_CLEARANCES.clearFloor in front,
   * named `forward approach`; the bookcase starts at the `+x` wall's run corner.
   * The figure is a coarse layout rule, not an accessibility claim.
   *
   * @param params The room layout and the positive number of desks.
   * @param seed Seeds the models.
   * @returns What stands in the room.
   */
  export function officeKit(params: IOfficeKitParams, seed?: number): Result {
    return createOfficeKit(params, seed);
  }

  /**
   * Furnish a bedroom: a bed with its head centred on the `-z` wall, and a
   * wardrobe and a chest on the `+z` wall facing the bed's foot.
   *
   * The roles are `bed`, `wardrobe` and `chest`. The bed keeps the clear floor
   * of ROOM_CLEARANCES.bedSide beside both long sides, the 2010 ADA Standards'
   * parallel approach of 806.2.3, named `left side` and `right side`. The
   * wardrobe starts at the `+z` wall's run corner and the chest follows it
   * `chestGap` metres along the run; each keeps the forward-approach clear
   * floor of ROOM_CLEARANCES.clearFloor in front, named `forward approach`. The
   * figures are a coarse layout rule, not an accessibility or code compliance
   * claim.
   *
   * @param params The room layout, the bed size and the wardrobe-to-chest gap.
   * @param seed Seeds the models.
   * @returns What stands in the room.
   */
  export function bedroomKit(params: IBedroomKitParams, seed?: number): Result {
    return bedroomKitEnvironmentFurnishingArchetype(params, seed);
  }

  /**
   * Furnish a room by relations: pieces against walls, after one another along
   * a wall, facing an earlier piece, or at an absolute position.
   *
   * Each piece is the role `<role>`. A `wall` relation without `after` starts at
   * the wall's run corner, shifted by its `offset`; with `after` it follows that
   * piece by `gap`. A `facing` relation stands in front of its target, turned
   * toward it.
   *
   * @param params The room layout and its pieces by role.
   * @returns What stands in the room.
   */
  export function furnishedRoom(params: IFurnishedRoomParams): Result {
    return createFurnishedRoom(params);
  }

  /**
   * Furnish a room with bench and free-weight stations.
   *
   * Each station has one bench and one dumbbell on each side, resting on the
   * floor. A bench's +Z end faces its seated approach. The roles are
   * `bench-1/bench`, `bench-1/dumbbell-left` on the bench's +X side and
   * `bench-1/dumbbell-right`.
   *
   * @param params The useful room layout and positive number of stations.
   * @param seed Seeds the models.
   * @returns What stands in the room.
   */
  export function gymKit(params: IGymKitParams, seed?: number): Result {
    return createGymKit(params, seed);
  }

  /**
   * Furnish a kitchen: one run along the `-z` wall of a refrigerator, a
   * counter, a range and a second counter, each abutting the one before.
   *
   * The roles are `refrigerator`, `counter-1`, `range` and `counter-2`. The
   * refrigerator starts at the run's corner. Each counter and the range keeps
   * the NKBA work aisle in front of it, as wide as its own box and named `work
   * aisle`: ROOM_CLEARANCES.workAisle for one cook and
   * ROOM_CLEARANCES.sharedWorkAisle for two. No archetype draws a kitchen sink,
   * so the kit has no sink role; a production that needs one adds a coarse
   * form. The figures are a coarse layout rule, not a code compliance claim.
   *
   * @param params The room layout and the number of cooks.
   * @param seed Seeds the models.
   * @returns What stands in the room, or the invalid cook count.
   */
  export function kitchenKit(params: IKitchenKitParams, seed?: number): Result {
    return createKitchenKit(params, seed);
  }

  /**
   * Furnish a living room: a sofa centred on the `-z` wall, a coffee table
   * facing it, two armchairs facing the sofa across the table and a bookcase
   * centred on the `-x` wall.
   *
   * The roles are `sofa`, `coffee`, `armchair-left`, `armchair-right` and
   * `bookcase`. The coffee table stands `tableGap` metres of clear floor out
   * from the sofa's front face. The armchairs stand `tableGap` beyond the
   * table's far face, facing the sofa, and `tableGap` apart. No clearance is
   * cited: no published standard read for this kit gives a distance between a
   * sofa and a coffee table.
   *
   * @param params The room layout and the sofa-to-table gap.
   * @param seed Seeds the models.
   * @returns What stands in the room.
   */
  export function livingRoomKit(
    params: ILivingRoomKitParams,
    seed?: number,
  ): Result {
    return livingRoomKitEnvironmentFurnishingArchetype(params, seed);
  }
}
