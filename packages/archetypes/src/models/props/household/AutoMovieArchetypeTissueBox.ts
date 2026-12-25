import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { TISSUE_BOX_UNITS } from "../../../internal/tissue-box/TISSUE_BOX_UNITS";
import { createTissueBoxArchetype } from "../../../internal/tissue-box/createTissueBoxArchetype";
import { TISSUE_BOX_COLORS } from "../../../internal/tissue-box/TISSUE_BOX_COLORS";

/** Declares a tissue dispenser box with a slot and a protruding tissue. */
export namespace AutoMovieArchetypeTissueBox {
  /**
   * Declare a tissue box standing on its base at Y zero, its long side along
   * `X`.
   *
   * The carton is hollow and holds a stack of tissues; its top carries an oval
   * slot with the top tissue standing gathered in it. `tissuePull` draws that
   * tissue up until its lower end leaves the slot, and the next one follows it and
   * stands in the slot at the end. The loose sheet in the hand from there on is a
   * separate `Tissue` model.
   *
   * @param params The required kind, source location, optional scene ID and
   *   that kind's authored dimensions.
   * @param seed Decides nothing here, since no size is drawn.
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
   * - `rest`: the underside it rests on.
   * - `leftGrip`, `rightGrip`: the `+X` and `-X` ends, one hand's flat hold each,
   *   to lift the box or slide it.
   * - `mouth`: the opening in the top, an aperture whose `+Z` goes down into the
   *   box.
   * - `pullTip`: the tip of the standing tissue, a precision pinch from above.
   * - `tissuePull`: the standing tissue's slide up out of the slot.
   * - `tissueRoot`: the line where the slot holds a limp tissue; present only with
   *   {@link IShared.sheet}.
   */
  export type Affordance =
    | "rest"
    | "leftGrip"
    | "rightGrip"
    | "mouth"
    | "pullTip"
    | "tissuePull"
    | "tissueRoot";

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
   *
   * Those of {@link Lesser} follow an authored share where they are left out.
   */
  export type Dimension =
    | SharedDimension
    | "length"
    | "width"
    | "side"
    | Lesser;

  /**
   * The sizes an author may leave to a share of the greater ones, metres:
   *
   * - `stackHeight`: the tissues left in the box, `stackGap` from its boards.
   * - `gatherWidth`: the standing tissue in the slot.
   * - `fanWidth`: the same tissue where it spreads under and over the slot.
   * - `fanHeight`: how high over the top it is spread; without a `sheet`.
   * - `tipWidth`: its tip.
   * - `fanSway`, `tipSway`: how far the spread part and the tip stand toward `+Z`
   *   off the slot's middle.
   */
  export type Lesser =
    | "stackHeight"
    | "stackGap"
    | "gatherWidth"
    | "fanWidth"
    | "fanHeight"
    | "tipWidth"
    | "fanSway"
    | "tipSway";

  /** What of the box has a colour of its own. */
  export type Colored = keyof typeof TISSUE_BOX_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = TISSUE_BOX_COLORS;

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    TISSUE_BOX_UNITS;

  /** No kind has a measured range; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { rectangular: {}, cube: {} };

  /**
   * One carton of each kind for a hundred tissues. The outside and the mass of
   * the full box are a maker's; the board, the slot and the tissue's tip are an
   * authored choice.
   *
   * @reference Tork, Soft Facial Tissues White 140280,
   *   https://www.torkglobal.com/gb/en/product/140280: the flat box 225 x 115 x
   *   52 mm and 162.58 g gross.
   * @reference Tork, Soft Facial Tissue Cube Box White 140278,
   *   https://www.torkglobal.com/gb/en/product/140278: the cube 111 x 111 x 124
   *   mm and 161.58 g gross.
   */
  export const REFERENCE: Readonly<{
    rectangular: Readonly<Record<SharedDimension | "length" | "width", number>>;
    cube: Readonly<Record<SharedDimension | "side", number>>;
  }> = {
    rectangular: {
      length: 0.225,
      width: 0.115,
      height: 0.052,
      wallThickness: 0.002,
      slotLength: 0.13,
      slotWidth: 0.025,
      tipHeight: 0.04,
      tipThickness: 0.001,
      mass: 0.16258,
    },
    cube: {
      side: 0.111,
      height: 0.124,
      wallThickness: 0.002,
      slotLength: 0.06,
      slotWidth: 0.03,
      tipHeight: 0.04,
      tipThickness: 0.001,
      mass: 0.16158,
    },
  };

  /** Source position and optional scene ID of any kind. */
  export interface IShared
    extends Record<SharedDimension, number>, Partial<Record<Lesser, number>> {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `tissueBox`. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /**
     * What was measured of the tissue, its warp upward. With it the part above the
     * slot is a limp sheet `fanWidth` wide that falls over; without it, the tissue
     * stands stiff in the form that `fanHeight`, `fanSway`, `tipWidth` and `tipSway` give.
     */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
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

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      rectangular: true,
      cube: true,
    }),
  } as const;
}
