import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareClothesIronPart } from "../../../internal/household-parts/declareClothesIronPart";
import { declareIroningBoardPart } from "../../../internal/household-parts/declareIroningBoardPart";
import { CLOTHES_IRON_BUILD } from "../../../internal/ironing-set/CLOTHES_IRON_BUILD";
import { IRONING_BOARD_BUILD } from "../../../internal/ironing-set/IRONING_BOARD_BUILD";
import { IRONING_SET_COLORS } from "../../../internal/ironing-set/IRONING_SET_COLORS";
import { IRONING_SET_DRESSES } from "../../../internal/ironing-set/IRONING_SET_DRESSES";
import { IRONING_SET_REFERENCE } from "../../../internal/ironing-set/IRONING_SET_REFERENCE";
import { IRONING_SET_UNITS } from "../../../internal/ironing-set/IRONING_SET_UNITS";
import { createClothesIron } from "../../../internal/ironing-set/createClothesIron";
import { createIroningBoard } from "../../../internal/ironing-set/createIroningBoard";
import { detailIroningSet } from "../../../internal/ironing-set/detailIroningSet";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a hand iron and a standing ironing board. */
export namespace AutoMovieArchetypeIroningSet {
  /**
   * Declare an iron or a board resting on the floor at Y zero, its nose toward
   * `+Z`.
   *
   * @param params The required kind, source location, optional scene ID and
   *   that kind's authored dimensions.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypeIroningSet.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeIroningSet.Affordance,
    AutoMovieArchetypeIroningSet.Dimension
  > {
    const model = params.kind === "clothesIron"
      ? createClothesIron(params, seed)
      : createIroningBoard(params, seed);
    return dressModel(model, detail, IRONING_SET_DRESSES[params.kind], () =>
      detailIroningSet(params),
    );
  }

  /**
   * The two kinds:
   *
   * - `clothesIron`: a hand steam iron.
   * - `ironingBoard`: a board standing at its stated height on two crossed
   *   frames that fold under it.
   */
  export type Kind = "clothesIron" | "ironingBoard";

  /**
   * Places and controls:
   *
   * - `grip`: the iron's carrying bar.
   * - `soleplate`: the iron's ironing face, facing down.
   * - `heelRest`: the back face the iron stands on when set down upright.
   * - `steamButton`, `dial`: the button on the bar and the heat knob.
   * - `steamButtonPush`: the button's top, which the thumb presses, moving with it.
   * - `boardTop`, `taperedNose`: the board's ironing faces.
   * - `ironRest`: the plate the iron is set on.
   * - `boardHeight`: lowers the board from its stated height, in metres, until
   *   the legs lie folded under it. No catch holds it: it stands where a motion
   *   puts it.
   * - `outerFrame`, `innerFrame`: the crossed legs, which follow the board.
   */
  export type Affordance =
    | "grip"
    | "soleplate"
    | "heelRest"
    | "steamButton"
    | "steamButtonPush"
    | "dial"
    | "boardTop"
    | "taperedNose"
    | "ironRest"
    | "boardHeight"
    | "outerFrame"
    | "innerFrame";

  /** The iron's measurements, metres except `mass` in kilograms. */
  export type IronDimension =
    | "soleLength"
    | "soleWidth"
    | "soleThickness"
    | "bodyHeight"
    | "handleHeight"
    | "handleDiameter"
    | "dialDiameter"
    | "buttonDiameter"
    | "buttonTravel"
    | "mass";

  /** The board's measurements, metres except `mass` in kilograms. */
  export type BoardDimension =
    | "height"
    | "boardLength"
    | "boardWidth"
    | "boardThickness"
    | "noseLength"
    | "legDiameter"
    | "restLength"
    | "mass";

  /**
   * Every measurement of either kind. Those after `mass` may be left out and
   * then take an estimated default or follow the others by estimated shares:
   *
   * - `soleLength`, `soleWidth`, `soleThickness`, `bodyHeight`: the iron.
   * - `handleHeight`, `handleDiameter`: the bar above the body and its girth.
   * - `dialDiameter`, `buttonDiameter`, `buttonTravel`: the controls.
   * - `height`: the board's ironing face above the floor.
   * - `boardLength`, `boardWidth`, `boardThickness`, `noseLength`: the top.
   * - `legDiameter`, `restLength`: the leg tubes and the iron rest.
   * - `mass`: the whole object.
   * - `heelWidth`: the iron's heel plate, metres.
   * - `buttonAhead`, `dialBehind`: the button's place ahead of the sole's middle
   *   and the dial's behind it, metres.
   * - `gripRoom`: the room under the bar over the dial that fingers need, metres; not
   *   checked when left out.
   * - `dialTurn`: the heat dial's whole turn, degrees.
   * - `noseWidth`, `restWidth`: the board's narrow end and the iron rest, metres.
   * - `rearFoot`, `frontFoot`: the feet's distances behind and ahead of the
   *   board's middle, metres.
   * - `outerFrameWidth`, `innerFrameWidth`: between the middles of each frame's
   *   two legs, metres.
   *
   * Neither heat nor steam is part of the model.
   */
  export type Dimension =
    | IronDimension
    | BoardDimension
    | "heelWidth"
    | "buttonAhead"
    | "dialBehind"
    | "gripRoom"
    | "dialTurn"
    | "noseWidth"
    | "restWidth"
    | "rearFoot"
    | "frontFoot"
    | "outerFrameWidth"
    | "innerFrameWidth";

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    IRONING_SET_UNITS;

  /** No kind has a measured range; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { clothesIron: {}, ironingBoard: {} };

  /** One layout of each kind. */
  export interface IReference {
    /** The iron. */
    readonly clothesIron: Readonly<Record<IronDimension, number>>;

    /** The board. */
    readonly ironingBoard: Readonly<Record<BoardDimension, number>>;
  }

  /**
   * One layout of each kind, for display and for callers without a measured
   * specimen. Its sizes are estimates. Pass it, or your own, to {@link create}.
   */
  export const REFERENCE: IReference = IRONING_SET_REFERENCE;

  /** Source position and optional scene ID of either kind. */
  export interface IShared {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `ironingSet`. */
    id?: string;
  }

  /** The iron's parameters. */
  export interface IIronParams extends IShared, Record<IronDimension, number> {
    /** How it is made, over {@link IRON_BUILD}. */
    build?: Partial<IIronBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<IronColored, string>>>;

    /** Selects the iron. */
    kind: "clothesIron";
    /** The heel plate's width; 0.72 of `soleWidth` when left out. */
    heelWidth?: number;
    /** The button ahead of the middle; 0.05 of `soleLength` when left out. */
    buttonAhead?: number;
    /** The dial behind the middle; 0.08 of `soleLength` when left out. */
    dialBehind?: number;
    /** Finger room between the bar and the dial; not checked when left out. */
    gripRoom?: number;
    /** The dial's turn; 270 degrees when left out. */
    dialTurn?: number;
  }

  /** The board's parameters. */
  export interface IBoardParams
    extends IShared, Record<BoardDimension, number> {
    /** How it is made, over {@link BOARD_BUILD}. */
    build?: Partial<IBoardBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<BoardColored, string>>>;

    /** Selects the board. */
    kind: "ironingBoard";
    /** The narrow end's width; 0.4 of `boardWidth` when left out. */
    noseWidth?: number;
    /** The iron rest's width; 0.6 of `boardWidth` when left out. */
    restWidth?: number;
    /** The rear feet behind the middle; 0.44 of `boardLength` when left out. */
    rearFoot?: number;
    /** The front feet ahead of the middle; 0.16 of `boardLength` when left out. */
    frontFoot?: number;
    /** Between the outer legs; 0.68 of `boardWidth` when left out. */
    outerFrameWidth?: number;
    /** Between the inner legs; 0.48 of `boardWidth` when left out. */
    innerFrameWidth?: number;
  }

  /** Either kind's parameters. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & (IIronParams | IBoardParams);

  /** How an iron is made. A share is of the size that its text names. */
  export interface IIronBuild {
    /** Points of the sole's edge from its square heel to its pointed nose. */
    plan: readonly IIronPoint[];

    /** How far the body reaches behind the middle, of the sole's length. */
    back: number;

    /** The body where it stands on the sole. */
    foot: IIronLevel;

    /** The body between its foot and its top. */
    waist: IIronWaist;

    /** The body where the controls stand on it. */
    top: IIronLevel;

    /** The plate the iron stands on. */
    heel: IIronHeel;

    /** The bar of the handle from the heel plate to the body. */
    bar: IIronBar;

    /** How far the steam button stands over the bar, of its travel. */
    button: number;

    /** Height of the dial, of its diameter. */
    dial: number;

    /** The mark on the dial, of its diameter. */
    mark: IIronMark;
  }

  /** A point of the sole's edge on one side. */
  export interface IIronPoint {
    /** Its distance from the middle line, of half the sole's width. */
    readonly across: number;

    /** Its distance from the heel, of the sole's length. */
    readonly along: number;
  }

  /** A level of the body, which has the sole's outline. */
  export interface IIronLevel {
    /** Its width, of the sole's. */
    wide: number;

    /** Its length, of the sole's. */
    long: number;
  }

  /** The body between its foot and its top. */
  export interface IIronWaist {
    /** Its height, of the body's. */
    up: number;

    /** Its width, of the sole's. */
    wide: number;

    /** Its length, of the sole's. */
    long: number;
  }

  /** The plate the iron stands on. */
  export interface IIronHeel {
    /** Height of its round top, of its own. */
    crown: number;

    /** Its thickness, of the sole's length. */
    deep: number;
  }

  /** The bar of the handle from the heel plate to the body. */
  export interface IIronBar {
    /** Where its level part ends, ahead of the middle, of the sole's length. */
    front: number;

    /** Where it comes down to the body, ahead of the middle, of the sole's length. */
    foot: number;

    /** Where it turns down to its foot, of the handle's height. */
    bend: number;
  }

  /** The mark on the dial, of its diameter. */
  export interface IIronMark {
    /** Its width. */
    wide: number;

    /** Its height. */
    high: number;

    /** Its length outward from the dial's middle. */
    long: number;
  }

  /** The making of an iron whose author states none. The sizes are estimates that an author can state over. */
  export const IRON_BUILD: Readonly<IIronBuild> = CLOTHES_IRON_BUILD;

  /** How an ironing board is made. A share is of the size that its text names. */
  export interface IBoardBuild {
    /** Thickness of the iron's rest, of the board's. */
    rest: number;

    /** Height of the outer frame's top bar when the board is folded, of a leg's diameter. */
    folded: number;
  }

  /**
   * The making of an ironing board whose author states none. The sizes are
   * estimates that an author can state over.
   */
  export const BOARD_BUILD: Readonly<IBoardBuild> = IRONING_BOARD_BUILD;

  /**
   * What of an iron has a color of its own:
   *
   * - `shell`: the body and the heel plate.
   * - `sole`: the soleplate.
   * - `grip`: the handle.
   * - `button`: the steam button.
   * - `dial`: the dial.
   * - `mark`: the mark on the dial.
   */
  export type IronColored =
    | "shell"
    | "sole"
    | "grip"
    | "button"
    | "dial"
    | "mark";

  /**
   * What of an ironing board has a color of its own:
   *
   * - `frame`: the frames and the iron's rest.
   * - `cloth`: the board's cover.
   * - `foot`: the feet.
   */
  export type BoardColored = "frame" | "cloth" | "foot";

  /** The colors of each kind, as `#rrggbb`. */
  export interface IColors {
    /** An iron. */
    clothesIron: Readonly<Record<IronColored, string>>;

    /** An ironing board. */
    ironingBoard: Readonly<Record<BoardColored, string>>;
  }

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<IColors> = IRONING_SET_COLORS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      clothesIron: true,
      ironingBoard: true,
    }),
  } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, making, colors and mass of an iron. */
  export interface IIronPartParams
    extends Readonly<Partial<Record<Exclude<IronDimension, "mass">, PartMeasure>>> {
    /** Selects the iron, also when absent. */
    readonly kind?: "clothesIron";

    /** How it is made, over {@link IRON_BUILD}. */
    readonly build?: Readonly<Partial<IIronBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<IronColored, string>>>;

    /** The heel plate's width; 0.72 of `soleWidth` when absent. */
    readonly heelWidth?: PartMeasure;

    /** The button ahead of the middle; 0.05 of `soleLength` when absent. */
    readonly buttonAhead?: PartMeasure;

    /** The dial behind the middle; 0.08 of `soleLength` when absent. */
    readonly dialBehind?: PartMeasure;

    /** The dial's whole turn, degrees; 270 when absent. */
    readonly dialTurn?: number;

    /** Mass, kilograms. Absent, the iron of {@link REFERENCE} has its own and any other one weighs by its materials. */
    readonly kg?: number;
  }

  /** Sizes, making, colors and mass of an ironing board. */
  export interface IBoardPartParams
    extends Readonly<Partial<Record<Exclude<BoardDimension, "mass">, PartMeasure>>> {
    /** Selects the board. */
    readonly kind: "ironingBoard";

    /** How it is made, over {@link BOARD_BUILD}. */
    readonly build?: Readonly<Partial<IBoardBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<BoardColored, string>>>;

    /** The narrow end's width; 0.4 of `boardWidth` when absent. */
    readonly noseWidth?: PartMeasure;

    /** The iron rest's width; 0.6 of `boardWidth` when absent. */
    readonly restWidth?: PartMeasure;

    /** The rear feet behind the middle; 0.44 of `boardLength` when absent. */
    readonly rearFoot?: PartMeasure;

    /** The front feet ahead of the middle; 0.16 of `boardLength` when absent. */
    readonly frontFoot?: PartMeasure;

    /** Between the outer legs; 0.68 of `boardWidth` when absent. */
    readonly outerFrameWidth?: PartMeasure;

    /** Between the inner legs; 0.48 of `boardWidth` when absent. */
    readonly innerFrameWidth?: PartMeasure;

    /** Mass, kilograms. Absent, the board of {@link REFERENCE} has its own and any other one weighs by its materials. */
    readonly kg?: number;
  }

  /** What either kind is made of as a part. */
  export type IPartParams = IIronPartParams | IBoardPartParams;

  /**
   * Declare an iron or a board standing on the origin, its nose toward `+Z`.
   *
   * - `clothesIron`: on its `soleplate`, with its `grip`, the `heelRest` it is stood on, the
   *   `steamButton` with `steamButtonPush` on it and the heat `dial`.
   * - `ironingBoard`: unfolded, with its faces `boardTop` and `taperedNose` and the `ironRest`.
   *   `boardHeight` lowers it, and `outerFrame` and `innerFrame` follow.
   *
   * @param params The kind and what differs from {@link REFERENCE} and the making.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return params.kind === "ironingBoard"
      ? declareIroningBoardPart(params, REFERENCE.ironingBoard, BOARD_BUILD)
      : declareClothesIronPart(params, REFERENCE.clothesIron, IRON_BUILD);
  }
}
