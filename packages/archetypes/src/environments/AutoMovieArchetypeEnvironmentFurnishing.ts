import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieEnvironmentObject,
  IAutoMovieEnvironmentPiece,
  IAutoMovieEnvironmentPieceRow,
  IAutoMoviePropSpec,
} from "@automovie/interface";

import { BEDROOM } from "../internal/room-furnishing/BEDROOM";
import { CAFE_ROOM } from "../internal/room-furnishing/CAFE_ROOM";
import { GYM_ROOM } from "../internal/room-furnishing/GYM_ROOM";
import { KITCHEN } from "../internal/room-furnishing/KITCHEN";
import { LIVING_ROOM } from "../internal/room-furnishing/LIVING_ROOM";
import { OFFICE_ROOM } from "../internal/room-furnishing/OFFICE_ROOM";
import { ROOM_CLEARANCES } from "../internal/room-furnishing/ROOM_CLEARANCES";
import { createEnvironmentProp } from "../internal/room-furnishing/createEnvironmentProp";
import { declareFurnishing } from "../internal/room-furnishing/declareFurnishing";
import { furnishPlan } from "../internal/room-furnishing/furnishPlan";
import type { AutoMovieArchetypeKitchenSink } from "../models/architecture/interior/AutoMovieArchetypeKitchenSink";
import type { AutoMovieArchetypeRange } from "../models/architecture/interior/AutoMovieArchetypeRange";
import type { AutoMovieArchetypeRefrigerator } from "../models/architecture/interior/AutoMovieArchetypeRefrigerator";
import type { AutoMovieArchetypeBookcase } from "../models/furniture/AutoMovieArchetypeBookcase";
import type { AutoMovieArchetypeDrawerUnit } from "../models/furniture/AutoMovieArchetypeDrawerUnit";
import type { AutoMovieArchetypeHingedCabinet } from "../models/furniture/AutoMovieArchetypeHingedCabinet";
import type { AutoMovieArchetypePlatformBed } from "../models/furniture/AutoMovieArchetypePlatformBed";
import type { AutoMovieArchetypeSeat } from "../models/furniture/AutoMovieArchetypeSeat";
import type { AutoMovieArchetypeTable } from "../models/furniture/AutoMovieArchetypeTable";
import type { AutoMovieArchetypeBench } from "../models/gym/AutoMovieArchetypeBench";
import type { AutoMovieArchetypeDumbbell } from "../models/gym/AutoMovieArchetypeDumbbell";

/**
 * Furnished rooms and single props for an environment.
 *
 * `furnishedRoom` takes any pieces in any relations. A plan is such a list whose
 * models and measures stay open, and `plannedRoom` fills it. Each kit fills one of
 * {@link AutoMovieArchetypeEnvironmentFurnishing.ROOMS}, whose pieces, gaps and
 * free floor the author states and whose places an override replaces. Another kind
 * of room is another list.
 */
export namespace AutoMovieArchetypeEnvironmentFurnishing {
  /**
   * What stands in one place of a kit: the sizes of the family the kit names
   * there, or the author's own model of any kind as `source`.
   */
  export type IPiece<Sizes> =
    | (Sizes & { readonly source?: undefined })
    | {
        /** The model that stands there, its front toward its own `+Z`. */
        readonly source: IAutoMovieEnvironmentModelSource;
      };

  /** Floor that a piece keeps free at one side, metres. */
  export interface IClearFloor {
    /**
     * Out from the piece.
     *
     * @exclusiveMinimum 0
     */
    readonly depth: number;

    /**
     * Along its side.
     *
     * @exclusiveMinimum 0
     */
    readonly width: number;
  }

  /**
   * Published clear floor, each figure with its source: `clearFloor` and
   * `bedSide` of the 2010 ADA Standards, and the NKBA work aisle for one cook,
   * `workAisle`, and for more, `sharedWorkAisle`. A coarse layout rule, not an
   * accessibility or code compliance claim.
   */
  export const CLEARANCES = ROOM_CLEARANCES;

  /**
   * The room a kit furnishes: one of a building's or a free-standing size, the
   * floor it keeps clear and the places that replace the kit's own.
   */
  export interface ILayout
    extends Pick<
      IAutoMovieEnvironmentFurnishing,
      "room" | "keepClear" | "overrides"
    > {}

  /** A number that a plan names and the author of a room states. */
  export interface IMeasure<Measure extends string> {
    /** Its name in the plan. */
    readonly measure: Measure;
  }

  /** Data whose numbers may be named measures. */
  export type IPlanned<Value, Measure extends string> = Value extends number
    ? Value | IMeasure<Measure>
    : Value extends object
      ? { readonly [K in keyof Value]: IPlanned<Value[K], Measure> }
      : Value;

  /** The model of one slot of a plan. */
  export interface IPlanModel<Measure extends string = string> {
    /**
     * The family that draws it from the sizes its author states, such as
     * `AutoMovieArchetypeSeat.create`.
     */
    create(params: object, seed?: number): IAutoMovieEnvironmentModelSource;

    /** What the plan itself fixes of those sizes, such as the kind. */
    readonly sizes?: Readonly<Record<string, string | number | IMeasure<Measure>>>;

    /** Its pieces stand only where the author fills the slot. */
    readonly optional?: true;
  }

  /** A piece of a plan, its model by the name of its slot. */
  export type IPlanPiece<
    Slot extends string = string,
    Measure extends string = string,
  > = IPlanned<Omit<IAutoMovieEnvironmentPiece, "model" | "prop">, Measure> & {
    readonly model: Slot;
  };

  /** A repeated group of a plan. */
  export type IPlanRow<
    Slot extends string = string,
    Measure extends string = string,
  > = IPlanned<Omit<IAutoMovieEnvironmentPieceRow, "pieces">, Measure> & {
    readonly pieces: readonly IPlanPiece<Slot, Measure>[];
  };

  /**
   * A kind of room as a list: which pieces stand in which relation to the walls and
   * to each other, the floor they keep free and the groups in rows.
   *
   * @template Slot The names of its models. Pieces of one slot share a model.
   * @template Measure The names of the numbers it leaves to the author.
   */
  export interface IRoomPlan<
    Slot extends string = string,
    Measure extends string = string,
  > {
    /** The family of each slot. */
    readonly models: Readonly<Record<Slot, IPlanModel<Measure>>>;

    /**
     * What a measure is where the author states none: a number, or what the author
     * states for another one.
     */
    readonly measures?: Readonly<
      Partial<Record<Measure, number | IMeasure<Measure>>>
    >;

    /** The pieces, in any order. */
    readonly pieces?: readonly IPlanPiece<Slot, Measure>[];

    /** The groups that stand many times. */
    readonly rows?: readonly IPlanRow<Slot, Measure>[];
  }

  /** What the author of a room states for its plan. */
  export interface IRoomChoices<
    Slot extends string = string,
    Measure extends string = string,
  > extends ILayout {
    /**
     * What stands in each slot. Undefined, the slot's family draws every size, or an
     * optional slot stays empty.
     */
    readonly models: Readonly<Record<Slot, IPiece<object> | undefined>>;

    /** Each measure; undefined for what the plan proposes. */
    readonly measures: Readonly<Record<Measure, number | undefined>>;

    /** Pieces that do not stand, by `<piece>` or, in a group, `<row>/<piece>`. */
    readonly without?: readonly string[];
  }

  /**
   * The plans of the kits. A plan of another kind of room may take pieces from
   * them.
   */
  export const ROOMS = {
    bedroom: BEDROOM,
    cafe: CAFE_ROOM,
    gym: GYM_ROOM,
    kitchen: KITCHEN,
    living: LIVING_ROOM,
    office: OFFICE_ROOM,
  } as const;

  /** A room whose furnishing leaves a walking aisle. */
  export interface ILayoutWithAisle extends ILayout {
    /**
     * Width in metres between repeated groups and at the room's sides. A walking
     * surface is clear for 0.915 m in the 2010 ADA Standards.
     *
     * @exclusiveMinimum 0
     */
    readonly aisle: number;
  }

  /** The room layout, a cafe's pieces and how many tables stand. */
  export interface ICafeKitParams extends ILayoutWithAisle {
    /** The service counter. */
    readonly counter: IPiece<
      Omit<
        AutoMovieArchetypeTable.IKindParams<"serviceCounter">,
        "location" | "kind" | "id"
      >
    >;

    /** Each dining table. */
    readonly table: IPiece<
      Omit<
        AutoMovieArchetypeTable.IKindParams<"dining">,
        "location" | "kind" | "id"
      >
    >;

    /** Each chair. */
    readonly chair: IPiece<
      Omit<AutoMovieArchetypeSeat.ISingleParams, "kind" | "id">
    >;

    /** The sides of a table with a chair; its front and its back when absent. */
    readonly seats?: readonly ("front" | "back" | "left" | "right")[];

    /**
     * Free floor in front of the counter, metres; the aisle when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly approach?: number;

    /**
     * Positive integer count of dining groups. A count the room cannot hold is
     * reported by the environment with the count that fits.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly tables: number;
  }

  /** The room layout, an office's pieces and how many desks stand. */
  export interface IOfficeKitParams extends ILayoutWithAisle {
    /** Each desk. */
    readonly desk: IPiece<
      Omit<
        AutoMovieArchetypeTable.IKindParams<"desk">,
        "location" | "kind" | "id"
      >
    >;

    /** Each desk's chair. */
    readonly chair: IPiece<
      Omit<AutoMovieArchetypeSeat.ISingleParams, "kind" | "id">
    >;

    /** The filing cabinet. */
    readonly filing: IPiece<
      Omit<
        AutoMovieArchetypeDrawerUnit.IFilingCabinetParams,
        "location" | "kind" | "id"
      >
    >;

    /** The bookcase. */
    readonly bookcase: IPiece<
      Omit<AutoMovieArchetypeBookcase.IParams, "location" | "id">
    >;

    /**
     * Free floor in front of the filing cabinet; `CLEARANCES.clearFloor` when
     * absent.
     */
    readonly approach?: IClearFloor;

    /**
     * Positive integer count of desk groups. A count the room cannot hold is
     * reported by the environment with the count that fits.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly desks: number;
  }

  /** The room layout, a bedroom's pieces and the wardrobe-to-chest gap. */
  export interface IBedroomKitParams extends ILayout {
    /** The bed, a household size by its `kind`. */
    readonly bed: IPiece<
      Omit<AutoMovieArchetypePlatformBed.IParams, "location" | "id">
    >;

    /** The wardrobe. */
    readonly wardrobe: IPiece<
      Omit<
        AutoMovieArchetypeHingedCabinet.IWardrobeParams,
        "location" | "kind" | "id"
      >
    >;

    /** The chest of drawers. */
    readonly chest: IPiece<
      Omit<
        AutoMovieArchetypeDrawerUnit.IChestParams,
        "location" | "kind" | "id"
      >
    >;

    /**
     * Gap in metres between the wardrobe's and the chest's boxes along the `+z`
     * wall.
     *
     * @minimum 0
     */
    readonly chestGap: number;

    /**
     * Free floor beside each long side of the bed; `CLEARANCES.bedSide` when
     * absent.
     */
    readonly bedSide?: IClearFloor;

    /**
     * Free floor in front of the wardrobe and of the chest;
     * `CLEARANCES.clearFloor` when absent.
     */
    readonly approach?: IClearFloor;
  }

  /** The room, its pieces in any order and its rows. */
  export interface IFurnishedRoomParams extends Omit<
    IAutoMovieEnvironmentFurnishing,
    "type"
  > {}

  /** The room layout, a station's equipment and how many stations stand. */
  export interface IGymKitParams extends ILayoutWithAisle {
    /** Each station's bench. */
    readonly bench: IPiece<
      | Omit<AutoMovieArchetypeBench.IFlatParams, "location">
      | Omit<AutoMovieArchetypeBench.IAdjustableParams, "location">
    >;

    /** The weight at each side of a bench. */
    readonly dumbbell: IPiece<
      Omit<AutoMovieArchetypeDumbbell.IParams, "location">
    >;

    /**
     * Free floor between a bench and each weight, metres; 0 when absent.
     *
     * @minimum 0
     */
    readonly reach?: number;

    /**
     * Positive integer count of free-weight stations. A count the room cannot
     * hold is reported by the environment with the count that fits.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly stations: number;
  }

  /** The room layout, a kitchen's pieces and its work aisle. */
  export interface IKitchenKitParams extends ILayout {
    /** The refrigerator; its family's own draw when absent. */
    readonly refrigerator?: IPiece<
      Omit<AutoMovieArchetypeRefrigerator.IParams, "location" | "id">
    >;

    /** Each of the two counters, as high as `counterHeight`. */
    readonly counter: IPiece<
      Omit<
        AutoMovieArchetypeTable.IKindParams<"counter">,
        "location" | "kind" | "id" | "height"
      >
    >;

    /** The range, as high as `counterHeight`; its family's draw when absent. */
    readonly range?: IPiece<
      Omit<AutoMovieArchetypeRange.IParams, "location" | "id" | "height">
    >;

    /** The sink after the second counter, as high as `counterHeight`; none when absent. */
    readonly sink?: IPiece<
      Omit<AutoMovieArchetypeKitchenSink.IParams, "location" | "id" | "rim">
    >;

    /**
     * Installed worktop height in metres, shared by both counters, the
     * freestanding range and the sink. A `source` stands as high as it is.
     *
     * @exclusiveMinimum 0
     */
    readonly counterHeight: number;

    /**
     * Free floor in front of the counters, the range and the sink, metres:
     * `CLEARANCES.workAisle.depth` for one cook and
     * `CLEARANCES.sharedWorkAisle.depth` for more.
     *
     * @exclusiveMinimum 0
     */
    readonly workAisle: number;
  }

  /** The room layout, a living room's pieces and their gaps. */
  export interface ILivingRoomKitParams extends ILayout {
    /** The sofa. */
    readonly sofa: IPiece<
      Omit<AutoMovieArchetypeSeat.ISharedSeatParams, "kind" | "id">
    >;

    /** The coffee table. */
    readonly coffee: IPiece<
      Omit<
        AutoMovieArchetypeTable.IKindParams<"coffee">,
        "location" | "kind" | "id"
      >
    >;

    /** Each of the two armchairs. */
    readonly armchair: IPiece<
      Omit<AutoMovieArchetypeSeat.ISingleParams, "kind" | "id">
    >;

    /** The bookcase. */
    readonly bookcase: IPiece<
      Omit<AutoMovieArchetypeBookcase.IParams, "location" | "id">
    >;

    /**
     * Clear floor in metres between the sofa's and the coffee table's front
     * faces, and between the table and the armchairs.
     *
     * @minimum 0
     */
    readonly tableGap: number;

    /** Clear floor between the two armchairs, metres; `tableGap` when absent. */
    readonly armchairGap?: number;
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
   * @param props The model and any claims about its place or asset reference.
   * @returns The object declaration that states the prop.
   */
  export function prop(
    props: Readonly<
      { model: IAutoMovieEnvironmentModelSource } &
        Pick<IAutoMoviePropSpec, "placement" | "modelRef">
    >,
  ): IAutoMovieEnvironmentObject {
    return createEnvironmentProp(props);
  }

  /**
   * Furnish a room with a service counter and dining groups of one table and
   * the chairs at its stated sides.
   *
   * The room's local +Z faces customers from the service counter. The roles are
   * `counter` and, for each group, `table-1`, `table-1/chair-near` on +Z,
   * `table-1/chair-far` on -Z, `table-1/chair-left` on +X and
   * `table-1/chair-right` on -X. A room anchor is `<role>/<affordance id>`, such
   * as `table-1/stack`, the support for a cup, or `table-1/chair-near/seat`.
   *
   * @param location Where the author's call stands, for the kit's own models.
   * @param params The room layout, the pieces and the number of tables.
   * @param seed Seeds the kit's own models.
   * @returns The room declaration. The environment compiler reports a room or
   *   an aisle without positive size and an override that names no piece.
   */
  export function cafeKit(
    location: IAutoMovieCompilerLocation | undefined,
    params: ICafeKitParams,
    seed?: number,
  ): IAutoMovieEnvironmentFurnishing {
    return furnishPlan(
      location,
      CAFE_ROOM,
      {
        ...params,
        models: { counter: params.counter, table: params.table, chair: params.chair },
        measures: { aisle: params.aisle, approach: params.approach, tables: params.tables },
        without: (["front", "back", "left", "right"] as const)
          .filter((side) => !(params.seats ?? ["front", "back"]).includes(side))
          .map((side) => `table/${CHAIRS[side]}`),
      },
      seed,
    );
  }

  /**
   * Furnish an office: repeated desks, each with a chair facing it, a filing
   * cabinet on the `-x` wall and a bookcase on the `+x` wall.
   *
   * The roles are `filing`, `bookcase` and, for each desk group, `desk-1` and
   * `desk-1/chair`. Each chair stands at its desk's front, turned to face the
   * desk. The filing cabinet stands near the `-x` wall's run corner, as far from
   * it as its clear floor overhangs the cabinet, and keeps `approach` free in
   * front, named `forward approach`; the bookcase starts at the `+x` wall's run
   * corner.
   *
   * @param location Where the author's call stands, for the kit's own models.
   * @param params The room layout, the pieces and the number of desks.
   * @param seed Seeds the kit's own models.
   * @returns The room declaration. The environment compiler reports a room or
   *   an aisle without positive size and an override that names no piece.
   */
  export function officeKit(
    location: IAutoMovieCompilerLocation | undefined,
    params: IOfficeKitParams,
    seed?: number,
  ): IAutoMovieEnvironmentFurnishing {
    return furnishPlan(
      location,
      OFFICE_ROOM,
      {
        ...params,
        models: {
          desk: params.desk,
          chair: params.chair,
          filing: params.filing,
          bookcase: params.bookcase,
        },
        measures: {
          aisle: params.aisle,
          approachDepth: params.approach?.depth,
          approachWidth: params.approach?.width,
          desks: params.desks,
        },
      },
      seed,
    );
  }

  /**
   * Furnish a bedroom: a bed with its head centred on the `-z` wall, and a
   * wardrobe and a chest on the `+z` wall facing the bed's foot.
   *
   * The roles are `bed`, `wardrobe` and `chest`. The bed keeps `bedSide` free
   * beside both long sides, named `left side` and `right side`. The wardrobe
   * starts at the `+z` wall's run corner and the chest follows it `chestGap`
   * metres along the run; each keeps `approach` free in front, named `forward
   * approach`.
   *
   * @param location Where the author's call stands, for the kit's own models.
   * @param params The room layout, the pieces and the wardrobe-to-chest gap.
   * @param seed Seeds the kit's own models.
   * @returns The room declaration. The environment compiler reports a negative
   *   gap, a room without positive size and an override that names no piece.
   */
  export function bedroomKit(
    location: IAutoMovieCompilerLocation | undefined,
    params: IBedroomKitParams,
    seed?: number,
  ): IAutoMovieEnvironmentFurnishing {
    return furnishPlan(
      location,
      BEDROOM,
      {
        ...params,
        models: {
          bed: params.bed,
          wardrobe: params.wardrobe,
          chest: params.chest,
        },
        measures: {
          bedSideDepth: params.bedSide?.depth,
          bedSideWidth: params.bedSide?.width,
          approachDepth: params.approach?.depth,
          approachWidth: params.approach?.width,
          chestGap: params.chestGap,
        },
      },
      seed,
    );
  }

  /**
   * Furnish a room by relations: pieces against walls, after one another along
   * a wall, beside or on another piece, or at a point, and groups in rows.
   *
   * The room's frame is at its floor centre, with walls at `x = ±width/2` and `z
   * = ±depth/2`. The environment compiler measures each piece by its model's
   * rest box, so a longer sofa moves the end table placed after it and keeps the
   * coffee table facing it centred. A relation may name any piece.
   * Each piece is staged as the role `<id>`, and its model affordances as
   * `<id>/<affordance id>`. A piece on a wall is mounted there, so a support
   * check can judge a hung mirror or board against it. Each piece is a prop,
   * without articulation when it states none.
   *
   * @param params The room, its pieces and its rows.
   * @returns The room declaration. The environment compiler reports the piece
   *   or the clearance that prevents furnishing.
   */
  export function furnishedRoom(
    params: IFurnishedRoomParams,
  ): IAutoMovieEnvironmentFurnishing {
    return declareFurnishing(params, params.pieces ?? [], params.rows);
  }

  /**
   * Furnish a room by a plan: one of {@link ROOMS} or a list of the author's own.
   *
   * Each piece is staged as the role `<id>` and each piece of a group as
   * {@link furnishedRoom} names it.
   *
   * @param location Where the author's call stands, for the plan's own models.
   * @param plan The kind of room as a list.
   * @param choices The room layout, the models, the measures and what stays away.
   * @param seed Seeds the plan's own models.
   * @returns The room declaration, as {@link furnishedRoom} returns it.
   */
  export function plannedRoom<Slot extends string, Measure extends string>(
    location: IAutoMovieCompilerLocation | undefined,
    plan: IRoomPlan<Slot, Measure>,
    choices: IRoomChoices<Slot, Measure>,
    seed?: number,
  ): IAutoMovieEnvironmentFurnishing {
    return furnishPlan(location, plan, choices, seed);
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
   * @param location Where the author's call stands, for the kit's own models.
   * @param params The useful room layout, the equipment and the number of
   *   stations.
   * @param seed Seeds the kit's own models.
   * @returns The room declaration. The environment compiler reports a room or
   *   an aisle without positive size and an override that names no piece.
   */
  export function gymKit(
    location: IAutoMovieCompilerLocation | undefined,
    params: IGymKitParams,
    seed?: number,
  ): IAutoMovieEnvironmentFurnishing {
    return furnishPlan(
      location,
      GYM_ROOM,
      {
        ...params,
        models: { bench: params.bench, dumbbell: params.dumbbell },
        measures: {
          aisle: params.aisle,
          reach: params.reach,
          stations: params.stations,
        },
      },
      seed,
    );
  }

  /**
   * Furnish a kitchen: one run along the `-z` wall of a refrigerator, a
   * counter, a range, a second counter and a stated sink, each abutting the one
   * before.
   *
   * The roles are `refrigerator`, `counter-1`, `range`, `counter-2` and, where
   * `sink` is stated, `sink`. The refrigerator starts at the run's corner. Each
   * piece after it keeps `workAisle` free in front of it, as wide as its own box
   * and named `work aisle`.
   *
   * @param location Where the author's call stands, for the kit's own models.
   * @param params The room layout, the pieces and the work aisle.
   * @param seed Seeds the kit's own models.
   * @returns The room declaration. Placement reports the role and work aisle
   *   that prevent furnishing, a room without positive size, and an override
   *   that names no piece.
   */
  export function kitchenKit(
    location: IAutoMovieCompilerLocation | undefined,
    params: IKitchenKitParams,
    seed?: number,
  ): IAutoMovieEnvironmentFurnishing {
    return furnishPlan(
      location,
      KITCHEN,
      {
        ...params,
        models: {
          refrigerator: params.refrigerator,
          counter: params.counter,
          range: params.range,
          sink: params.sink,
        },
        measures: {
          counterHeight: params.counterHeight,
          workAisle: params.workAisle,
        },
      },
      seed,
    );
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
   * far face, and the two stand `armchairGap` apart, centred on the sofa. No
   * clearance is cited: no published standard read for this kit gives a distance
   * between a sofa and a coffee table.
   *
   * @param location Where the author's call stands, for the kit's own models.
   * @param params The room layout, the pieces and their gaps.
   * @param seed Seeds the kit's own models.
   * @returns The room declaration. Placement reports a negative gap, the role
   *   that prevents furnishing, a room without positive size, and an override
   *   that names no piece.
   */
  export function livingRoomKit(
    location: IAutoMovieCompilerLocation | undefined,
    params: ILivingRoomKitParams,
    seed?: number,
  ): IAutoMovieEnvironmentFurnishing {
    return furnishPlan(
      location,
      LIVING_ROOM,
      {
        ...params,
        models: {
          sofa: params.sofa,
          coffee: params.coffee,
          armchair: params.armchair,
          bookcase: params.bookcase,
        },
        measures: { tableGap: params.tableGap, armchairGap: params.armchairGap },
      },
      seed,
    );
  }
}

/** The name of the chair at each side of a cafe's table. */
const CHAIRS = {
  front: "chair-near",
  back: "chair-far",
  left: "chair-left",
  right: "chair-right",
} as const;
