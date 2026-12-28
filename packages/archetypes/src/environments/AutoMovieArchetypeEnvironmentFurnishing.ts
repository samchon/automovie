import type {
  IAutoMovieArchetypeError,
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerReference,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieEnvironmentObject,
  IAutoMovieEnvironmentPiece,
  IAutoMovieEnvironmentPieceRow,
  IAutoMoviePart,
  IAutoMoviePartCopy,
  IAutoMoviePartFrame,
  IAutoMoviePartOpening,
  IAutoMoviePartPlacement,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
  IAutoMoviePropSpec,
  IAutoMovieResult,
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
import { declareBedroomSpace } from "../internal/space-templates/declareBedroomSpace";
import { declareCafeSpace } from "../internal/space-templates/declareCafeSpace";
import { declareGymSpace } from "../internal/space-templates/declareGymSpace";
import { declareKitchenSpace } from "../internal/space-templates/declareKitchenSpace";
import { declareLivingRoomSpace } from "../internal/space-templates/declareLivingRoomSpace";
import { declareOfficeSpace } from "../internal/space-templates/declareOfficeSpace";
import { declareRoomPlacementSet } from "../internal/space-templates/declareRoomPlacementSet";
import { declareRoomSpace } from "../internal/space-templates/declareRoomSpace";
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

  /** A replaceable part, registered `part-model` reference, or explicit use for a room-kit slot. */
  export type IRoomPartSlot =
    | IAutoMoviePart
    | IAutoMovieCompilerReference<"part-model">
    | IAutoMoviePartUse;

  /** One single named piece placed directly inside a room placement set. */
  export interface IPlacementPiece {
    /** Literal placement identifier unique within the room space. */
    readonly name: string;

    /** Part occurrence placed at `frame`. */
    readonly part: IRoomPartSlot;

    /** Rigid frame relative to the room origin in metres and unit quaternion. */
    readonly frame: IAutoMoviePartFrame;

    /** Authored source location carried for diagnostics. */
    readonly location?: IAutoMovieCompilerLocation;
  }

  /** One repeated part group positioned by explicit keyed copies in a room placement set. */
  export interface IPlacementGroup {
    /** Literal group name unique within the room space. */
    readonly name: string;

    /** Shared part definition instantiated for each keyed copy. */
    readonly part: IRoomPartSlot;

    /** Group origin frame relative to the room origin. */
    readonly frame: IAutoMoviePartFrame;

    /** Keyed occurrences placed relative to `frame`. */
    readonly copies: readonly IAutoMoviePartCopy[];

    /** Authored source location carried for diagnostics. */
    readonly location?: IAutoMovieCompilerLocation;
  }

  /** Input constructing a pure placement set of single pieces and keyed repeated groups. */
  export interface IPlacementSetProps {
    /** Single named pieces in the room. */
    readonly pieces?: readonly IPlacementPiece[];

    /** Repeated keyed groups in the room. */
    readonly groups?: readonly IPlacementGroup[];
  }

  /** Shared room-space envelope fields accepted by every composable room kit. */
  interface IRoomSpaceEnvelope {
    /** Literal space identifier. */
    readonly id: string;

    /** Optional base environment layout providing walls, floor and bare openings. */
    readonly layout?: IAutoMovieEnvironmentDeclaration;

    /** Additional placements appended beside the kit's own placement set. */
    readonly places?: readonly IAutoMoviePartPlacement[];

    /** Wall opening installations consuming bare openings in `layout`. */
    readonly openings?: readonly IAutoMoviePartOpening[];

    /** Nested child spaces instantiated inside this room space. */
    readonly children?: readonly IAutoMoviePartSpace.IChild[];

    /** Authored source location carried for diagnostics. */
    readonly location?: IAutoMovieCompilerLocation;
  }

  /** Input composing a custom room space from single placements and keyed repeated groups. */
  export interface IRoomSpaceProps
    extends IRoomSpaceEnvelope,
      IPlacementSetProps {}

  /** Shared plan dimensions for a rectangular composable room kit. */
  interface IRoomKitSpaceBase extends IRoomSpaceEnvelope {
    /**
     * Interior room width along local `X`, in metres.
     *
     * @exclusiveMinimum 0
     */
    readonly width: number;

    /**
     * Interior room depth along local `Z`, in metres.
     *
     * @exclusiveMinimum 0
     */
    readonly depth: number;
  }

  /** Input composing a bedroom space and placement set from replaceable part slots. */
  export interface IBedroomSpaceProps extends IRoomKitSpaceBase {
    /** Replaceable bed part or reference; defaults to a minimal bed envelope. */
    readonly bed?: IRoomPartSlot;

    /** Replaceable wardrobe part or reference; defaults to a minimal wardrobe envelope. */
    readonly wardrobe?: IRoomPartSlot;

    /** Replaceable chest part or reference; defaults to a minimal chest envelope. */
    readonly chest?: IRoomPartSlot;

    /** Authored bed depth along `Z` in metres; `2.0` when absent. */
    readonly bedDepth?: number;

    /** Authored wardrobe width along `X` in metres; `1.2` when absent. */
    readonly wardrobeWidth?: number;

    /** Authored wardrobe depth along `Z` in metres; `0.6` when absent. */
    readonly wardrobeDepth?: number;

    /** Authored chest width along `X` in metres; `0.9` when absent. */
    readonly chestWidth?: number;

    /** Authored chest depth along `Z` in metres; `0.5` when absent. */
    readonly chestDepth?: number;

    /**
     * Clear gap along `+Z` wall between wardrobe and chest in metres; `0.25` when absent.
     *
     * @minimum 0
     */
    readonly chestGap?: number;
  }

  /** Input composing a cafe space and keyed dining placement set from replaceable part slots. */
  export interface ICafeSpaceProps extends IRoomKitSpaceBase {
    /** Replaceable service counter part or reference. */
    readonly counter?: IRoomPartSlot;

    /** Replaceable dining table part or reference. */
    readonly table?: IRoomPartSlot;

    /** Replaceable dining chair part or reference. */
    readonly chair?: IRoomPartSlot;

    /** Sides of each table receiving a chair; `["front", "back"]` when absent. */
    readonly seats?: readonly ("front" | "back" | "left" | "right")[];

    /**
     * Positive integer count of keyed dining tables (`table-1`..`table-N`).
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly tables: number;

    /**
     * Clear aisle between dining groups in metres.
     *
     * @exclusiveMinimum 0
     */
    readonly aisle: number;

    /** Free floor in front of the service counter in metres; `aisle` when absent. */
    readonly approach?: number;

    /** Authored counter depth in metres; `0.75` when absent. */
    readonly counterDepth?: number;

    /** Authored table width in metres; `0.8` when absent. */
    readonly tableWidth?: number;

    /** Authored table depth in metres; `0.8` when absent. */
    readonly tableDepth?: number;

    /** Chair center offset past each table edge in metres; `0.55` when absent. */
    readonly chairOffset?: number;

    /** Center-to-center pitch between keyed tables in metres; `tableWidth + aisle` when absent. */
    readonly pitch?: number;
  }

  /** Input composing a gym space and keyed free-weight station placement set. */
  export interface IGymSpaceProps extends IRoomSpaceEnvelope {
    /** Replaceable bench part or reference exposing `seat` (e.g. AC35 bench). */
    readonly bench?: IRoomPartSlot;

    /** Replaceable dumbbell part or reference exposing `grip` (e.g. AC35 dumbbell). */
    readonly dumbbell?: IRoomPartSlot;

    /**
     * Positive integer count of keyed stations (`station-1`..`station-N`).
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly stations: number;

    /**
     * Clear aisle between neighboring stations in metres.
     *
     * @exclusiveMinimum 0
     */
    readonly aisle: number;

    /**
     * Side reach from each bench edge to its left and right dumbbell in metres; `0.35` when absent.
     *
     * @minimum 0
     */
    readonly reach?: number;

    /** Authored bench width in metres; `0.35` when absent. */
    readonly benchWidth?: number;

    /** Authored bench length in metres; `1.25` when absent. */
    readonly benchLength?: number;

    /** Center-to-center pitch between keyed stations in metres; `benchWidth + 2 * reach + aisle` when absent. */
    readonly pitch?: number;
  }

  /** Input composing a kitchen space and single-wall placement set. */
  export interface IKitchenSpaceProps extends IRoomKitSpaceBase {
    /** Replaceable refrigerator part or reference. */
    readonly refrigerator?: IRoomPartSlot;

    /** Replaceable counter part or reference shared by `counter-1` and `counter-2`. */
    readonly counter?: IRoomPartSlot;

    /** Replaceable range part or reference. */
    readonly range?: IRoomPartSlot;

    /** Optional replaceable sink part or reference; omitted leaves no `sink` placement. */
    readonly sink?: IRoomPartSlot;

    /**
     * Installed worktop height in metres.
     *
     * @exclusiveMinimum 0
     */
    readonly counterHeight: number;

    /** Authored run depth along `Z` in metres; `0.65` when absent. */
    readonly runDepth?: number;

    /** Authored refrigerator width in metres; `0.8` when absent. */
    readonly refrigeratorWidth?: number;

    /** Authored counter width in metres; `0.9` when absent. */
    readonly counterWidth?: number;

    /** Authored range width in metres; `0.76` when absent. */
    readonly rangeWidth?: number;

    /** Authored sink width in metres; `0.8` when absent. */
    readonly sinkWidth?: number;
  }

  /** Input composing a living room space and placement set. */
  export interface ILivingRoomSpaceProps extends IRoomKitSpaceBase {
    /** Replaceable sofa part or reference. */
    readonly sofa?: IRoomPartSlot;

    /** Replaceable coffee table part or reference. */
    readonly coffee?: IRoomPartSlot;

    /** Replaceable armchair part or reference shared by `armchair-left` and `armchair-right`. */
    readonly armchair?: IRoomPartSlot;

    /** Replaceable bookcase part or reference. */
    readonly bookcase?: IRoomPartSlot;

    /**
     * Clear floor between sofa and coffee table and between table and armchairs in metres.
     *
     * @minimum 0
     */
    readonly tableGap: number;

    /** Clear floor between the two armchairs in metres; `tableGap` when absent. */
    readonly armchairGap?: number;

    /** Authored sofa depth in metres; `0.9` when absent. */
    readonly sofaDepth?: number;

    /** Authored coffee table depth in metres; `0.6` when absent. */
    readonly coffeeDepth?: number;

    /** Authored armchair width in metres; `0.85` when absent. */
    readonly armchairWidth?: number;

    /** Authored armchair depth in metres; `0.85` when absent. */
    readonly armchairDepth?: number;

    /** Authored bookcase depth in metres; `0.35` when absent. */
    readonly bookcaseDepth?: number;
  }

  /** Input composing an office space and keyed workstation placement set. */
  export interface IOfficeSpaceProps extends IRoomKitSpaceBase {
    /** Replaceable desk part or reference. */
    readonly desk?: IRoomPartSlot;

    /** Replaceable office chair part or reference. */
    readonly chair?: IRoomPartSlot;

    /** Replaceable filing cabinet part or reference. */
    readonly filing?: IRoomPartSlot;

    /** Replaceable bookcase part or reference. */
    readonly bookcase?: IRoomPartSlot;

    /**
     * Positive integer count of keyed desk groups (`desk-1`..`desk-N`).
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly desks: number;

    /**
     * Clear aisle between desk rows in metres.
     *
     * @exclusiveMinimum 0
     */
    readonly aisle: number;

    /** Authored desk width in metres; `1.4` when absent. */
    readonly deskWidth?: number;

    /** Authored desk depth in metres; `0.75` when absent. */
    readonly deskDepth?: number;

    /** Chair offset past the desk front edge in metres; `0.6` when absent. */
    readonly chairOffset?: number;

    /** Authored filing cabinet depth in metres; `0.55` when absent. */
    readonly filingDepth?: number;

    /** Authored bookcase depth in metres; `0.35` when absent. */
    readonly bookcaseDepth?: number;

    /** Center-to-center pitch between keyed desks in metres; `deskDepth + chairOffset + aisle` when absent. */
    readonly pitch?: number;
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

  /** Build a pure placement set of single named pieces and keyed repeated groups. */
  export function placementSet(
    input: IPlacementSetProps,
  ): readonly IAutoMoviePartPlacement[] {
    return declareRoomPlacementSet(input);
  }

  /** Compose a reusable room space from a placement set, optional layout, openings and child spaces. */
  export function roomSpace(input: IRoomSpaceProps): IAutoMoviePartSpace {
    return declareRoomSpace(input);
  }

  /** Compose a bedroom room kit as a reusable space and placement set. */
  export function bedroomSpace(input: IBedroomSpaceProps): IAutoMoviePartSpace {
    return declareBedroomSpace(input);
  }

  /**
   * Compose a cafe room kit as a reusable space and keyed dining placement set.
   *
   * @returns The space. When `tables` cannot stand, the result is a failure that reports it,
   *   and its value is the space without the tables and their chairs.
   */
  export function cafeSpace(
    input: ICafeSpaceProps,
  ): IAutoMovieResult<IAutoMoviePartSpace, IAutoMovieArchetypeError> {
    return declareCafeSpace(input);
  }

  /**
   * Compose a gym room kit as a reusable space and keyed bench/dumbbell station placement set.
   *
   * @returns The space. When `stations` cannot stand, the result is a failure that reports it,
   *   and its value is the space without the benches and their dumbbells.
   */
  export function gymSpace(
    input: IGymSpaceProps,
  ): IAutoMovieResult<IAutoMoviePartSpace, IAutoMovieArchetypeError> {
    return declareGymSpace(input);
  }

  /** Compose a single-wall kitchen room kit as a reusable space and placement set. */
  export function kitchenSpace(input: IKitchenSpaceProps): IAutoMoviePartSpace {
    return declareKitchenSpace(input);
  }

  /** Compose a living room kit as a reusable space and placement set. */
  export function livingRoomSpace(
    input: ILivingRoomSpaceProps,
  ): IAutoMoviePartSpace {
    return declareLivingRoomSpace(input);
  }

  /**
   * Compose an office room kit as a reusable space and keyed workstation placement set.
   *
   * @returns The space. When `desks` cannot stand, the result is a failure that reports it,
   *   and its value is the space without the desks and their chairs.
   */
  export function officeSpace(
    input: IOfficeSpaceProps,
  ): IAutoMovieResult<IAutoMoviePartSpace, IAutoMovieArchetypeError> {
    return declareOfficeSpace(input);
  }
}

/** The name of the chair at each side of a cafe's table. */
const CHAIRS = {
  front: "chair-near",
  back: "chair-far",
  left: "chair-left",
  right: "chair-right",
} as const;
