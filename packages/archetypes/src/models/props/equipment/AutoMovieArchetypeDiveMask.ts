import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLine,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import { DIVE_MASK_COLORS } from "../../../internal/wearable-geometry/DIVE_MASK_COLORS";
import { DIVE_MASK_REFERENCE } from "../../../internal/wearable-geometry/DIVE_MASK_REFERENCE";
import { DIVE_MASK_UNITS } from "../../../internal/wearable-geometry/DIVE_MASK_UNITS";
import { createDiveMaskArchetype } from "../../../internal/wearable-geometry/createDiveMaskArchetype";
import { declareDiveMaskPart } from "../../../internal/wearable-geometry/declareDiveMaskPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a diving mask over the eyes and the nose. */
export namespace AutoMovieArchetypeDiveMask {
  /**
   * A diving mask over the eyes and nose. Its origin is the lens' centre, `+Z`
   * out of the face and `+Y` up. `wear` is the skirt's inside, `+Y` toward the
   * face, which seats on the face over the eyes and nose; `nose` is the nose
   * pocket a hand pinches to equalize. A hollow skirt stands behind the lens, and
   * the strap runs from its sides round the back of the head.
   *
   * @param params The lens's authored size, the mask's mass and any size of its
   *   skirt and strap.
   * @param seed The draw's seed; no dimension is left to draw.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeDiveMask.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeDiveMask.Affordance,
    AutoMovieArchetypeDiveMask.Dimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createDiveMaskArchetype(physical, seed),
      detail,
      FITTING_DETAILS.diveMask,
    );
  }

  /* The dive mask's dimensions and socket. */
  /**
   * The affordance ids. The mask's origin is the lens's centre, `+Z` out of the
   * face and `+Y` up:
   *
   * - `wear`: the skirt's inside, `seatDepth` behind the lens's back, a socket
   *   whose `+Y` points back toward the face along `-Z` and whose `+X` runs along
   *   `X`. It seats on the wearer's face over the eyes and nose.
   * - `nose`: the nose pocket at the lens's bottom edge, `noseReach` forward, an
   *   unrotated socket a hand pinches to equalize.
   * - `leftStrapMount`, `rightStrapMount`: the strap's ends on the skirt's sides, at `+X` and
   *   `-X`.
   */
  export type Affordance = "wear" | "nose" | "leftStrapMount" | "rightStrapMount";

  /** The lens' width and height, and the mask's mass. */
  export type LensDimension = "width" | "height" | "mass";

  /**
   * The rest of the mask, metres:
   *
   * - `lensDepth`: the lens in its frame, from front to back.
   * - `skirtDepth`, `skirtThickness`: the hollow skirt behind it.
   * - `strapReach`: from the skirt back to the inside of the strap, behind the
   *   wearer's head.
   * - `strapHeight`, `strapThickness`: the strap's section.
   * - `seatDepth`: from the lens's back to the front of the face in the skirt.
   * - `noseReach`: from the lens's middle forward to the nose pocket's pinch.
   */
  export type ShapeDimension =
    | "lensDepth"
    | "skirtDepth"
    | "skirtThickness"
    | "strapReach"
    | "strapHeight"
    | "strapThickness"
    | "seatDepth"
    | "noseReach";

  /** Every dimension of a mask. */
  export type Dimension = LensDimension | ShapeDimension;

  /**
   * One complete layout for display and for callers without a measured diving
   * mask. Its sizes are estimates that an author can state over.
   */
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    ...DIVE_MASK_REFERENCE,
    width: 0.155,
    height: 0.08,
    mass: 0.2,
  };

  /**
   * The parts that have a color of their own:
   *
   * - `lens`: the lens in its frame.
   * - `skirt`: the skirt behind it.
   * - `strap`: the strap.
   */
  export type Colored = "lens" | "skirt" | "strap";

  /** The authored colors of a diving mask whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = DIVE_MASK_COLORS;

  /** Source location, optional scene identity and positive dimensions. */
  export interface IParams
    extends
      Record<LensDimension, number>,
      Partial<Record<ShapeDimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** Scene subject id. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /**
     * What was measured of the strap's whole cross section, its `bend` over the flat
     * side; stiff when absent.
     */
    matter?: IAutoMovieModelLine.IMatter;
  }

  /** Units of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    DIVE_MASK_UNITS;

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a diving mask is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Measured strap stiffness; stiff when absent. */
    readonly matter?: IAutoMovieModelLine.IMatter;

    /** Mass of the diving mask, kilograms. */
    readonly kg?: number;
  }

  /** Declare a diving mask centred on its lens with `wear`, `nose` and strap mount sites. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareDiveMaskPart(params, REFERENCE);
  }
}
