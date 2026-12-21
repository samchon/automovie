import type { AutoMovieArchetypeBench } from "../models/gym/AutoMovieArchetypeBench";
import type { AutoMovieArchetypeDumbbell } from "../models/gym/AutoMovieArchetypeDumbbell";
import type {
  IAutoMovieEnvironmentModelSource,
  IAutoMovieEnvironmentObject,
  IAutoMovieFurnishingLayout,
  IAutoMovieFurnishingPiece,
  IAutoMovieCompilerLocation,
  IAutoMoviePropSpec,
} from "@automovie/interface";

import { BEDROOM_CHEST_GAP } from "../internal/room-furnishing/BEDROOM_CHEST_GAP";
import { LIVING_ROOM_TABLE_GAP } from "../internal/room-furnishing/LIVING_ROOM_TABLE_GAP";
import { createBedroomKit } from "../internal/room-furnishing/createBedroomKit";
import { createCafeKit } from "../internal/room-furnishing/createCafeKit";
import { createEnvironmentProp } from "../internal/room-furnishing/createEnvironmentProp";
import { createFurnishedRoom } from "../internal/room-furnishing/createFurnishedRoom";
import { createGymKit } from "../internal/room-furnishing/createGymKit";
import { createKitchenKit } from "../internal/room-furnishing/createKitchenKit";
import { createLivingRoomKit } from "../internal/room-furnishing/createLivingRoomKit";
import { createOfficeKit } from "../internal/room-furnishing/createOfficeKit";

/** Furnished rooms and single props for an environment. */
export namespace AutoMovieArchetypeEnvironmentFurnishing {
  /** The room layout and the positive integer count of the kit's repeated group. */
  export interface ICafeKitParams extends IAutoMovieFurnishingLayout {
    /** Assembled mass in kilograms. */
    readonly counterMass: number;
    /** Assembled mass in kilograms. */
    readonly tableMass: number;
    /** Assembled dining chair mass in kilograms. */
    readonly chairMass: number;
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
    /** Installed dimension in metres. */
    readonly deskLength: number;
    /** Assembled mass in kilograms. */
    readonly deskMass: number;
    /** Authored office chair width (m) and mass (kg). */
    readonly chair: {
      readonly seatWidth: number;
      readonly mass: number;
    };
    /** Authored filing cabinet dimensions (m), drawer travel (m) and mass (kg). */
    readonly filing: {
      readonly width: number;
      readonly depth: number;
      readonly height: number;
      readonly travel: number;
      readonly mass: number;
    };
    /** Assembled bookcase mass in kilograms. */
    readonly bookcaseMass: number;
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
    /** Authored mattress thickness in metres. */
    readonly bedThickness: number;
    /** Assembled bed mass in kilograms. */
    readonly bedMass: number;
    /** Authored wardrobe height (m) and mass (kg). */
    readonly wardrobe: {
      readonly height: number;
      readonly mass: number;
    };
    /** Authored chest of drawers height (m) and mass (kg). */
    readonly chest: {
      readonly height: number;
      readonly mass: number;
    };

    /**
     * Gap in metres between the wardrobe's and the chest's boxes along the `+z`
     * wall. The default is
     * {@link AUTO_MOVIE_ENVIRONMENT_FURNISHING_BEDROOM_CHEST_GAP}.
     */
    readonly chestGap?: number;
  }

  /** The room layout and its ordered pieces. */
  export interface IFurnishedRoomParams extends IAutoMovieFurnishingLayout {
    /** Pieces by role, resolved in record order. */
    readonly pieces: Readonly<Record<string, Omit<IAutoMovieFurnishingPiece, "model"> & { readonly model: IAutoMovieEnvironmentModelSource }>>;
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
    /** Equipment repeated at each station. */
    readonly bench: Omit<AutoMovieArchetypeBench.IParams, "location">;
    readonly dumbbell: Omit<AutoMovieArchetypeDumbbell.IParams, "location">;
  }

  /** The room layout and the number of cooks the work aisle serves. */
  export interface IKitchenKitParams extends IAutoMovieFurnishingLayout {
    /** Installed dimension in metres. */
    readonly counterLength: number;
    /** Assembled mass in kilograms. */
    readonly counterMass: number;
    /**
     * Installed worktop height in metres, shared by both counters and the
     * freestanding range. Defaults to the counter table band's standard height.
     */
    readonly counterHeight?: number;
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
    /** Installed dimension in metres. */
    readonly coffeeHeight: number;
    /** Assembled mass in kilograms. */
    readonly coffeeMass: number;
    /** Authored sofa seat depth, back height, arm height (m) and mass per place (kg). */
    readonly sofa: {
      readonly seatDepth: number;
      readonly backHeight: number;
      readonly armHeight: number;
      readonly mass: number;
    };
    /** Authored armchair width (m) and mass (kg). */
    readonly armchair: {
      readonly seatWidth: number;
      readonly mass: number;
    };
    /** Assembled bookcase mass in kilograms. */
    readonly bookcaseMass: number;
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
   * @returns The object declaration that states the prop.
   */
  export function prop(
    props: Readonly<
      { model: IAutoMovieEnvironmentModelSource } &
        Pick<IAutoMoviePropSpec, "placement" | "modelRef"> &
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
   * `counter` and, for each group, `table-1`, `table-1/chair-near` on +Z and
   * `table-1/chair-far` on -Z. A room anchor is `<role>/<affordance id>`, such as
   * `table-1/stack`, the support for a cup, or `table-1/chair-near/seat`.
   *
   * @param params The room layout and positive number of dining tables.
   * @param seed Seeds the models.
   * @returns The room declaration. The environment compiler refuses a room or
   *   an aisle without positive size and an override that names no piece.
   */
  export function cafeKit(
    location: IAutoMovieCompilerLocation,
    params: ICafeKitParams,
    seed?: number,
  ): ReturnType<typeof createCafeKit> {
    return createCafeKit(location, params, seed);
  }

  /**
   * Furnish an office: repeated desks, each with an office chair facing it, a
   * filing cabinet on the `-x` wall and a bookcase on the `+x` wall.
   *
   * The roles are `filing`, `bookcase` and, for each desk group, `desk-1` and
   * `desk-1/chair`. Each chair stands at its desk's front, turned to face the
   * desk. The filing cabinet stands near the `-x` wall's run corner, as far from
   * it as its clear floor overhangs the cabinet, and keeps the forward-approach
   * clear floor of ROOM_CLEARANCES.clearFloor in front, named `forward
   * approach`; the bookcase starts at the `+x` wall's run corner. The figure is
   * a coarse layout rule, not an accessibility claim.
   *
   * @param params The room layout and the positive number of desks.
   * @param seed Seeds the models.
   * @returns The room declaration. The environment compiler refuses a room or
   *   an aisle without positive size and an override that names no piece.
   */
  export function officeKit(
    location: IAutoMovieCompilerLocation,
    params: IOfficeKitParams,
    seed?: number,
  ): ReturnType<typeof createOfficeKit> {
    return createOfficeKit(location, params, seed);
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
   * @returns The room declaration, or the finding of a negative gap. The
   *   environment compiler refuses a room or an aisle without positive size and
   *   an override that names no piece.
   */
  export function bedroomKit(
    location: IAutoMovieCompilerLocation,
    params: IBedroomKitParams,
    seed?: number,
  ): ReturnType<typeof createBedroomKit> {
    return createBedroomKit(location, params, seed);
  }

  /**
   * Furnish a room by relations: pieces against walls, after one another along
   * a wall, facing an earlier piece, or at an absolute position.
   *
   * The room's frame is at its floor centre, with walls at `x = ±width/2` and `z
   * = ±depth/2`. The environment compiler measures each piece by its model's
   * rest box, so a reseeded sofa that grows moves the end table placed after it
   * and keeps the coffee table facing it centred. A relation names only an
   * earlier piece in record order. Each piece is staged as the role `<role>`,
   * and its model affordances as `<role>/<affordance id>`. Each piece a `wall`
   * relation placed is mounted on its wall, so a support check can judge a hung
   * mirror or board against it.
   *
   * @param params The room layout and its pieces by role.
   * @returns The room declaration, or the relations that cannot be read.
   *   Placement reports the role or the clearance that prevents furnishing.
   */
  export function furnishedRoom(
    params: IFurnishedRoomParams,
  ): ReturnType<typeof createFurnishedRoom> {
    return createFurnishedRoom(params);
  }

  /**
   * Furnish a room with bench and free-weight stations.
   *
   * Each station has one bench and one dumbbell on each side, resting on the
   * floor. A bench's +Z end faces its seated approach. The roles are `bench-1`,
   * `bench-1/dumbbell-left` and `bench-1/dumbbell-right`. Use `bench-1/seat` for
   * a sitting contact and `bench-1/dumbbell-left/grip` to aim at a weight. Left
   * means +X for a person facing local +Z.
   *
   * @param params The useful room layout and positive number of stations.
   * @param seed Seeds the models.
   * @returns The room declaration. The environment compiler refuses a room or
   *   an aisle without positive size and an override that names no piece.
   */
  export function gymKit(
    location: IAutoMovieCompilerLocation,
    params: IGymKitParams,
    seed?: number,
  ): ReturnType<typeof createGymKit> {
    return createGymKit(location, params, seed);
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
   * @returns The room declaration. Placement reports the role and work aisle
   *   that prevent furnishing, a room without positive size, and an override
   *   that names no piece.
   */
  export function kitchenKit(
    location: IAutoMovieCompilerLocation,
    params: IKitchenKitParams,
    seed?: number,
  ): ReturnType<typeof createKitchenKit> {
    return createKitchenKit(location, params, seed);
  }

  /**
   * Furnish a living room: a sofa centred on the `-z` wall, a coffee table
   * facing it, two armchairs facing the sofa across the table and a bookcase
   * centred on the `-x` wall.
   *
   * The roles are `sofa`, `coffee`, `armchair-left` (on the sofa's local -X
   * side), `armchair-right` and `bookcase`. The coffee table stands `tableGap`
   * metres of clear floor out from the sofa's front face, centred on it. Each
   * armchair faces the sofa with its front face `tableGap` beyond the table's
   * far face, and the two stand `tableGap` apart, centred on the sofa. No
   * clearance is cited: no published standard read for this kit gives a distance
   * between a sofa and a coffee table.
   *
   * @param params The room layout and the sofa-to-table gap.
   * @param seed Seeds the models.
   * @returns The room declaration, or the finding of a negative gap. Placement
   *   reports the role that prevents furnishing, a room or an aisle without
   *   positive size, and an override that names no piece.
   */
  export function livingRoomKit(
    location: IAutoMovieCompilerLocation,
    params: ILivingRoomKitParams,
    seed?: number,
  ): ReturnType<typeof createLivingRoomKit> {
    return createLivingRoomKit(location, params, seed);
  }
}
