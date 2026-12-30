import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLine,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { FACE_MASK_BUILD } from "../../../internal/face-mask/FACE_MASK_BUILD";
import { FACE_MASK_COLORS } from "../../../internal/face-mask/FACE_MASK_COLORS";
import { FACE_MASK_UNITS } from "../../../internal/face-mask/FACE_MASK_UNITS";
import { createFaceMaskArchetype } from "../../../internal/face-mask/createFaceMaskArchetype";
import { declareFaceMaskPart } from "../../../internal/face-mask/declareFaceMaskPart";

/** Declares a surgical, cloth or respirator face mask with ear loops. */
export namespace AutoMovieArchetypeFaceMask {
  /**
   * Declare a mask whose inner face is the plane Z zero, chin edge at Y zero and
   * front toward `+Z`; the ear loops reach back toward `-Z`.
   *
   * @param params The required kind, source location, optional scene ID and
   *   the authored dimensions.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeFaceMask.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFaceMask.Affordance,
    AutoMovieArchetypeFaceMask.Dimension
  > {
    return createFaceMaskArchetype(params, seed);
  }

  /** The pleated surgical mask, the sewn cloth mask and the cupped respirator. */
  export type Kind = "pleatedSurgical" | "cloth" | "respirator";

  /** What a mask is made as; a named kind states it. */
  export type IForm = ICup | ISheet;

  /** A moulded cup whose rim lies on the face. */
  export interface ICup {
    shell: "cup";
  }

  /** A sheet from cheek to cheek. */
  export interface ISheet {
    /** `flat` across its front, or `seamed` down its middle. */
    shell: "flat" | "seamed";

    /** Whether three pleats cross it; none when absent. */
    pleated?: boolean;
  }

  /**
   * Places of the mask:
   *
   * - `wear`: the middle of the inner face, seated over nose and mouth.
   * - `topEdge`: the middle of the upper edge, facing up; a mask pulled down lies
   *   with it under the chin.
   * - `leftEarLoop`, `rightEarLoop`: the back of each loop, toward `+X`, `-X`.
   * - `leftLoopUpper`, `leftLoopLower`, `rightLoopUpper`, `rightLoopLower`: where
   *   each loop is fast to the mask.
   * - `noseBridge`: the wire a finger pinches at the top.
   * - `chinEdge`: the bottom edge a hand pulls.
   */
  export type Affordance =
    | "wear"
    | "topEdge"
    | "leftEarLoop"
    | "rightEarLoop"
    | "leftLoopUpper"
    | "leftLoopLower"
    | "rightLoopUpper"
    | "rightLoopLower"
    | "noseBridge"
    | "chinEdge";

  /** Width, height, depth, thickness and loop reach in metres, mass in kg. */
  export type AuthoredDimension =
    | "width"
    | "height"
    | "depth"
    | "thickness"
    | "loopReach"
    | "mass";

  /** The stated sizes and the two chords of the cup where the loops meet its rim. */
  export type Dimension =
    | AuthoredDimension
    | "halfWidth"
    | "upperOffset"
    | "lowerOffset"
    | "upperSpread"
    | "lowerSpread";

  /** A mask by its name, or by the author's own form. */
  export type IParams = INamedParams | IFormParams;

  /** A named mask. */
  export interface INamedParams extends IBaseParams {
    /** Selects the form and the color of the mask. */
    kind: Kind;
    form?: undefined;
  }

  /** A mask of the author's own form. */
  export interface IFormParams extends IBaseParams {
    kind?: undefined;

    /** What the mask is made as. */
    form: IForm;
  }

  /** Source location, optional scene ID and the authored dimensions. */
  export interface IBaseParams extends Record<AuthoredDimension, number> {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `faceMask`. */
    id?: string;

    /**
     * What was measured of the shell's layers together, the warp running from
     * cheek to cheek. Without it the shell is rigid. With it the shell is limp,
     * held where its ear loops are fast and by its nose wire.
     */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /** What was measured of an ear loop's whole cross section; stiff when absent. */
    elastic?: IAutoMovieModelLine.IMatter;

    /**
     * What differs from {@link COLORS}, as `#rrggbb`; a form without a name has a
     * cloth mask's.
     */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** What differs from {@link BUILD}. */
    build?: Partial<IBuild>;
  }

  /** What has a color of its own: the `shell`, the ear `loops`, the `pleats` and the nose `wire`. */
  export type Colored = "shell" | "loops" | "pleats" | "wire";

  /** The colors of each kind where the author states none. */
  export const COLORS: Readonly<Record<Kind, Readonly<Record<Colored, string>>>> = FACE_MASK_COLORS;

  /** A mask's cords, wire and pleats. */
  export interface IBuild {
    /** An ear loop's radius, metres. */
    cord: number;

    /** The loops' density beside the shell's and the wire's. */
    cordDensity: number;

    /** Heights where a loop leaves the mask, shares of its height. */
    loops: { lower: number; upper: number };

    /** Heights of the three pleats, shares of the mask's height. */
    pleats: { lower: number; middle: number; upper: number };

    /** Breadth of each pleat, a share of the mask's width. */
    pleatSpan: number;

    /** How thick a pleat's fold is, over the cloth's thickness. */
    pleatWidth: number;

    /**
     * How far a seamed mask's top and chin stand out at the seam, a share of its
     * depth and its thickness together.
     */
    ends: number;

    /** Length of the nose wire on a flat mask, a share of its width. */
    bridge: number;

    /** Breadth of a pleated mask's level front between its cheeks, a share of its width. */
    front: number;

    /** Length of the chin edge that a hand draws down, a share of its width. */
    chin: number;

    /**
     * The nose wire: how thick it is, over the cloth's thickness, and on a cup,
     * seen from the middle of its rim, how far it leans from straight up toward
     * the front and how far it runs to each side, degrees.
     */
    wire: { width: number; lean: number; spread: number };
  }

  /** The stock cords, wire and pleats. The sizes are estimates that an author can state over. */
  export const BUILD: Readonly<IBuild> = FACE_MASK_BUILD;

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    FACE_MASK_UNITS;

  /** No kind has a measured range; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { pleatedSurgical: {}, cloth: {}, respirator: {} };

  /**
   * One layout of each kind, for display and for callers without a measured
   * mask. Its sizes are estimates that an author can state over.
   */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Record<AuthoredDimension, number>>>
  > = {
    pleatedSurgical: {
      width: 0.175,
      height: 0.095,
      depth: 0.03,
      thickness: 0.001,
      loopReach: 0.06,
      mass: 0.004,
    },
    cloth: {
      width: 0.19,
      height: 0.13,
      depth: 0.05,
      thickness: 0.002,
      loopReach: 0.06,
      mass: 0.012,
    },
    respirator: {
      width: 0.13,
      height: 0.14,
      depth: 0.055,
      thickness: 0.002,
      loopReach: 0.08,
      mass: 0.009,
    },
  };

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      pleatedSurgical: true,
      cloth: true,
      respirator: true,
    }),
  } as const;

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a face mask is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<AuthoredDimension, "mass">, PartMeasure>>> {
    /** Which named mask; `pleatedSurgical` when absent. */
    readonly kind?: Kind;

    /** Explicit shell form overriding {@link kind}. */
    readonly form?: IForm;

    /** Measured shell cloth stiffness; stiff when absent. */
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /** Measured ear loop elastic stiffness; stiff when absent. */
    readonly elastic?: IAutoMovieModelLine.IMatter;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** What differs from {@link BUILD}. */
    readonly build?: Partial<IBuild>;

    /** Mass of the mask, kilograms. */
    readonly kg?: number;
  }

  /** Declare a surgical, cloth or respirator face mask with ear loops and handling sites. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareFaceMaskPart(params, REFERENCE);
  }
}
