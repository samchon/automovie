import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { TISSUE_BOX_UNITS } from "../../../internal/tissue-box/TISSUE_BOX_UNITS";
import { createTissueBoxArchetype } from "../../../internal/tissue-box/createTissueBoxArchetype";

/** Declares a tissue dispenser box with a slot and a protruding tissue. */
export namespace AutoMovieArchetypeTissueBox {
  /**
   * Declare a tissue box standing on its base at Y zero, its long side along
   * `X`.
   *
   * The carton is hollow and holds a stack of tissues; its top carries an oval
   * slot with the top tissue standing gathered in it. `tissuePull` draws that
   * tissue up until its lower end leaves the slot; the loose sheet in the hand
   * from there on is a separate `Tissue` model.
   *
   * @param params The required kind, source location, optional scene ID and
   *   that kind's authored dimensions.
   * @param seed Optional seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeTissueBox.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTissueBox.Affordance,
    AutoMovieArchetypeTissueBox.Dimension
  > {
    return createTissueBoxArchetype(params, seed);
  }

  /**
   * The two kinds of carton:
   *
   * - `rectangular`: a long box.
   * - `cube`: a box with equal length and width.
   */
  export type Kind = "rectangular" | "cube";

  /**
   * Places and joint of the box:
   *
   * - `base`: the underside it rests on.
   * - `gripLeft`, `gripRight`: the `+X` and `-X` ends, one hand's flat hold each,
   *   to lift the box or slide it.
   * - `slot`: the opening in the top, an aperture whose `+Z` goes down into the
   *   box.
   * - `pullTip`: the tip of the standing tissue, a precision pinch from above.
   * - `tissuePull`: the standing tissue's slide up out of the slot.
   */
  export type Affordance =
    | "base"
    | "gripLeft"
    | "gripRight"
    | "slot"
    | "pullTip"
    | "tissuePull";

  /** The measurements both kinds have, metres except `mass` in kilograms. */
  export type SharedDimension =
    | "height"
    | "wallThickness"
    | "slotLength"
    | "slotWidth"
    | "tipHeight"
    | "tipThickness"
    | "mass";

  /**
   * Every measurement:
   *
   * - `length`, `width`: a rectangular carton along `X` and `Z`.
   * - `side`: a cube carton's length and width.
   * - `height`: the top above the base.
   * - `wallThickness`: the board's thickness.
   * - `slotLength`, `slotWidth`: the slot along `X` and `Z`.
   * - `tipHeight`, `tipThickness`: the tissue above the top.
   * - `mass`: the filled box.
   */
  export type Dimension = SharedDimension | "length" | "width" | "side";

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    TISSUE_BOX_UNITS;

  /** No kind has a measured range; every value is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { rectangular: {}, cube: {} };

  /** One authored carton of each kind; no product was measured for it. */
  export const REFERENCE: Readonly<{
    rectangular: Readonly<Record<SharedDimension | "length" | "width", number>>;
    cube: Readonly<Record<SharedDimension | "side", number>>;
  }> = {
    rectangular: {
      length: 0.24,
      width: 0.12,
      height: 0.075,
      wallThickness: 0.002,
      slotLength: 0.13,
      slotWidth: 0.025,
      tipHeight: 0.04,
      tipThickness: 0.001,
      mass: 0.2,
    },
    cube: {
      side: 0.115,
      height: 0.13,
      wallThickness: 0.002,
      slotLength: 0.06,
      slotWidth: 0.03,
      tipHeight: 0.04,
      tipThickness: 0.001,
      mass: 0.15,
    },
  };

  /** Source position and optional scene ID of any kind. */
  export interface IShared extends Record<SharedDimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `tissueBox`. */
    id?: string;
  }

  /** A rectangular carton's parameters. */
  export interface IRectangularParams extends IShared {
    /** Selects the long box. */
    kind: "rectangular";

    /** Size along `X`, metres. */
    length: number;

    /** Size along `Z`, metres. */
    width: number;
  }

  /** A cube carton's parameters. */
  export interface ICubeParams extends IShared {
    /** Selects the cube. */
    kind: "cube";

    /** Size along `X` and `Z`, metres. */
    side: number;
  }

  /** Either kind's parameters. */
  export type IParams = IRectangularParams | ICubeParams;
}
