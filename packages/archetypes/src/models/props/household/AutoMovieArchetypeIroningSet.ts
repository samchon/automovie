import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { IRONING_SET_REFERENCE } from "../../../internal/ironing-set/IRONING_SET_REFERENCE";
import { IRONING_SET_UNITS } from "../../../internal/ironing-set/IRONING_SET_UNITS";
import { createClothesIron } from "../../../internal/ironing-set/createClothesIron";
import { createIroningBoard } from "../../../internal/ironing-set/createIroningBoard";

/** Declares a hand iron and a standing ironing board. */
export namespace AutoMovieArchetypeIroningSet {
  /**
   * Declare an iron or a board resting on the floor at Y zero, its nose toward
   * `+Z`.
   *
   * @param params The required kind, source location, optional scene ID and
   *   that kind's authored dimensions.
   * @param seed Optional seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeIroningSet.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeIroningSet.Affordance,
    AutoMovieArchetypeIroningSet.Dimension
  > {
    return params.kind === "clothesIron"
      ? createClothesIron(params, seed)
      : createIroningBoard(params, seed);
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
   * - `handle`: the iron's carrying bar.
   * - `soleplate`: the iron's ironing face, facing down.
   * - `heelRest`: the back face the iron stands on when set down upright.
   * - `steamButton`, `dial`: the button on the bar and the heat knob.
   * - `steamButtonPad`: the button's top, which the thumb presses, moving with it.
   * - `boardTop`, `taperedNose`: the board's ironing faces.
   * - `ironRest`: the plate the iron is set on.
   * - `boardHeight`: lowers the board from its stated height, in metres, until
   *   the legs lie folded under it. No catch holds it: it stands where a motion
   *   puts it.
   * - `outerFrame`, `innerFrame`: the crossed legs, which follow the board.
   */
  export type Affordance =
    | "handle"
    | "soleplate"
    | "heelRest"
    | "steamButton"
    | "steamButtonPad"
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
   * then take an authored default or follow the others by authored shares:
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
   * - `gripRoom`: the room under the bar over the dial that fingers need, metres.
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

  /** No kind has a measured range; every value is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { clothesIron: {}, ironingBoard: {} };

  /** One authored layout of each kind. */
  export interface IReference {
    /** One authored iron. */
    readonly clothesIron: Readonly<Record<IronDimension, number>>;

    /** One authored board. */
    readonly ironingBoard: Readonly<Record<BoardDimension, number>>;
  }

  /**
   * One authored layout for each, for display and for callers without a
   * measured specimen. Pass it, or your own, to {@link create}.
   */
  export const REFERENCE: IReference = IRONING_SET_REFERENCE;

  /** Source position and optional scene ID of either kind. */
  export interface IShared {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `ironingSet`. */
    id?: string;
  }

  /** The iron's parameters. */
  export interface IIronParams extends IShared, Record<IronDimension, number> {
    /** Selects the iron. */
    kind: "clothesIron";
    /** The heel plate's width; 0.72 of `soleWidth` when left out. */
    heelWidth?: number;
    /** The button ahead of the middle; 0.05 of `soleLength` when left out. */
    buttonAhead?: number;
    /** The dial behind the middle; 0.08 of `soleLength` when left out. */
    dialBehind?: number;
    /** Finger room between the bar and the dial; 0.035 m when left out. */
    gripRoom?: number;
    /** The dial's turn; 270 degrees when left out. */
    dialTurn?: number;
  }

  /** The board's parameters. */
  export interface IBoardParams extends IShared, Record<BoardDimension, number> {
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
  export type IParams = IIronParams | IBoardParams;
}
