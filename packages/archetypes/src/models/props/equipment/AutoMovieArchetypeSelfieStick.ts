import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { quantity } from "../../../internal/authored-measures/quantity";
import { quotient } from "../../../internal/authored-measures/quotient";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { sprungClampDrawings } from "../../../internal/prop-detail/sprungClampDrawings";
import { SELFIE_COLORS } from "../../../internal/selfie-stick/SELFIE_COLORS";
import { SELFIE_STICK_DRESS } from "../../../internal/selfie-stick/SELFIE_STICK_DRESS";
import { SELFIE_UNITS } from "../../../internal/selfie-stick/SELFIE_UNITS";
import { createSelfieStickArchetype } from "../../../internal/selfie-stick/createSelfieStickArchetype";
import { declareSelfieStickPart } from "../../../internal/stand-forms/declareSelfieStickPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a telescoping handheld phone mount. */
export namespace AutoMovieArchetypeSelfieStick {
  /**
   * Declare a selfie stick along `+Y` from the end of its grip, its shutter
   * button and phone clamp facing `+Z`. Use `detail: "high"` to show the rubber
   * rings of the grip, the domed button and the ribbed jaws.
   *
   * @param params Source location, optional scene ID, number of tubes and cloth
   *   of the strap, every main dimension and any lesser one.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    const { detail, ...own } = params;
    return dressModel(
      createSelfieStickArchetype(own, seed),
      detail,
      SELFIE_STICK_DRESS,
      () => sprungClampDrawings<Dimension>(
        quotient<Dimension>(quantity("bevel"), quantity("jawThickness")),
      ),
    );
  }

  /**
   * A selfie stick as a composable part, at the sizes of {@link REFERENCE} where the author
   * states no other.
   *
   * It stands as {@link create} stands it, and its places have the names of
   * {@link Affordance}. A measured strap hangs from its seam. The reference mass holds for the reference
   * sizes, and any other stick weighs by its matter unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSelfieStickPart(params, REFERENCE);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from {@link REFERENCE}. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Colours of the built-in pieces, overriding only the named entries of {@link COLORS}. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Measured fabric of the wrist strap. Omit for a rigid panel. */
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /**
     * How many tubes slide in one another, the fast one counted; `7` when absent.
     *
     * @type uint32
     * @minimum 2
     */
    readonly tubes?: number;

    /** Mass of the whole stick, kilograms. */
    readonly kg?: number;
  }

  /**
   * - `grip`: the handle.
   * - `shutterButton`: the thumb button.
   * - `shutterButtonPush`: the button's face, facing `+Z` and moving with it.
   * - `phoneMount`: the face the phone stands on in the clamp.
   * - `wristStrap`: where the loop below the handle bears on the wrist.
   * - `extension`: the whole draw of the stick; the inner tubes, `tube1` and on,
   *   follow it.
   * - `clampPitch`: the clamp's nod, positive forward.
   * - `clampOpening`: the upper jaw's draw against its spring.
   * - `strapSeam`: where the loop is fast to the handle's end.
   */
  export type Affordance =
    | "grip"
    | "shutterButton"
    | "shutterButtonPush"
    | "phoneMount"
    | "wristStrap"
    | "strapSeam"
    | "extension"
    | "clampPitch"
    | "clampOpening"
    | `tube${number}`;

  /**
   * Sizes in metres, the pitch in degrees and the mass in kilograms.
   * `shaftDiameter` is that of the widest tube, `sectionLength` the length of
   * every tube, `neckLength` how far the last one stands out of the others when
   * closed, and `extension` the draw of all together. `strapRadius` runs to the
   * middle of the strap's thickness.
   */
  export type MainDimension =
    | "gripLength"
    | "gripDiameter"
    | "shaftDiameter"
    | "sectionLength"
    | "neckLength"
    | "overlap"
    | "extension"
    | "clampWidth"
    | "clampDepth"
    | "clampHeight"
    | "clampTravel"
    | "jawThickness"
    | "pitchTravel"
    | "buttonDiameter"
    | "buttonTravel"
    | "strapRadius"
    | "mass";

  /**
   * Lesser sizes in metres, each an estimated share of a main one while the
   * author states none.
   *
   * - `tubeWall`, `tubePlay`: the wall of each tube and the gap to the one round
   *   it.
   * - `gripFloor`: how far the handle's end closes its bore.
   * - `headDiameter`, `headSeat`: the ball the clamp turns with, and how far it is
   *   let into the lower jaw.
   * - `backWidth`, `bevel`: the clamp's back and the cut of its edges.
   * - `buttonPlace`, `buttonHeight`, `buttonSeat`: the button's height on the
   *   handle, how far it stands proud and how far it is let in.
   * - `strapWidth`, `strapThickness`: the strap's flat cross-section.
   */
  export type LesserDimension =
    | "tubeWall"
    | "tubePlay"
    | "gripFloor"
    | "headDiameter"
    | "headSeat"
    | "backWidth"
    | "bevel"
    | "buttonPlace"
    | "buttonHeight"
    | "buttonSeat"
    | "strapWidth"
    | "strapThickness";

  /** Every size of the stick. */
  export type Dimension = MainDimension | LesserDimension;

  /** Source location, optional scene ID, tubes and cloth, and the dimensions. */
  export interface IParams
    extends
      Record<MainDimension, number>,
      Partial<Record<LesserDimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    /**
     * How many tubes slide in one another, the fast one counted; `7` when absent.
     *
     * @type uint32
     * @minimum 2
     */
    tubes?: number;
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** The strap's measured cloth. Absent, the strap is a stiff ring. */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  }

  /** What of the stick has a colour of its own. */
  export type Colored = keyof typeof SELFIE_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = SELFIE_COLORS;

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SELFIE_UNITS;

  /** No dimension is sampled; the author states every value. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand>>
  > = {};

  /** One stick, about 0.2 m closed and 1 m drawn; its sizes are estimates. */
  export const REFERENCE: Readonly<Record<MainDimension, number>> = {
    gripLength: 0.11,
    gripDiameter: 0.032,
    shaftDiameter: 0.022,
    sectionLength: 0.16,
    neckLength: 0.012,
    overlap: 0.02,
    extension: 0.8,
    clampWidth: 0.03,
    clampDepth: 0.025,
    clampHeight: 0.07,
    clampTravel: 0.025,
    jawThickness: 0.006,
    pitchTravel: 90,
    buttonDiameter: 0.012,
    buttonTravel: 0.001,
    strapRadius: 0.035,
    mass: 0.2,
  };
}
