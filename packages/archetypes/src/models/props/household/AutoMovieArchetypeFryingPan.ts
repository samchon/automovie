import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { lippedWall } from "../../../internal/detail-forms/lippedWall";
import { FRYING_PAN_BANDS } from "../../../internal/frying-pan/FRYING_PAN_BANDS";
import { FRYING_PAN_BUILD } from "../../../internal/frying-pan/FRYING_PAN_BUILD";
import { FRYING_PAN_COLORS } from "../../../internal/frying-pan/FRYING_PAN_COLORS";
import { FRYING_PAN_DRESS } from "../../../internal/frying-pan/FRYING_PAN_DRESS";
import { FRYING_PAN_REFERENCE } from "../../../internal/frying-pan/FRYING_PAN_REFERENCE";
import { FRYING_PAN_UNITS } from "../../../internal/frying-pan/FRYING_PAN_UNITS";
import { createFryingPanArchetype } from "../../../internal/frying-pan/createFryingPanArchetype";
import { declareFryingPanPart } from "../../../internal/household-parts/declareFryingPanPart";
import type { IObjectPart } from "../../../internal/object-parts/IObjectPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a sloped skillet with a long handle and an optional helper loop. */
export namespace AutoMovieArchetypeFryingPan {
  /**
   * Declare a skillet standing on its base at Y zero, its rim at `depth` and
   * its long handle leaving the wall below the rim toward `+Z`.
   *
   * The pan has a flat cooking floor and a wall that widens to the rim. The
   * long handle leaves a bracket on the wall below the rim by a short metal
   * tang and rises by `handleRise`; `handleLength` is its reach from the wall.
   * With `helperGrip`, a short round loop leaves the opposite side of the
   * wall.
   *
   * @param params Source location, optional scene ID, the authored dimensions
   *   and the optional helper handle.
   * @param seed Optional seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypeFryingPan.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFryingPan.Affordance,
    AutoMovieArchetypeFryingPan.Dimension
  > {
    const model = createFryingPanArchetype(params, seed);
    // A curved wall under a lip that rolls out.
    return dressModel(model, detail, FRYING_PAN_DRESS, () =>
      lippedWall(model, /^wall$/, {
        rows: [
          [0, 0],
          [0.08, 0.2],
          [0.24, 0.42],
          [0.6, 0.74],
        ],
        bead: 0.5,
      }),
    );
  }

  /**
   * Places and controls of the skillet:
   *
   * - `grip`: the long grip along the `+Z` handle bar, taken from above. Its
   *   `+Z` axis lies across the handle, along the model's `-X`.
   * - `helperGrip`: the hook grip on the outer run of the `-Z` helper loop,
   *   present only when the helper handle is requested.
   * - `inside`: the flat inner floor, facing up.
   * - `edge`: the open mouth over the rim, facing up.
   */
  export type Affordance =
    | "grip"
    | "helperGrip"
    | "inside"
    | "edge";

  /**
   * Authored measurements of the skillet, metres except `mass` in kilograms:
   *
   * - `diameter`: the outer rim diameter.
   * - `depth`: the rim above the pan's base.
   * - `floorDiameter`: the flat inner cooking floor.
   * - `wallThickness`: the wall and floor thickness.
   * - `handleLength`: the long handle's reach beyond its root inside the wall.
   * - `handleRise`: how far the long handle's far end stands above its root.
   * - `handleWidth`: the handle's width across.
   * - `handleThickness`: the handle's thickness.
   * - `helperHandleLength`: how far the helper loop reaches beyond the wall,
   *   present only with the helper handle.
   * - `helperHandleWidth`: clear width across the helper loop, present only
   *   with the helper handle.
   * - `helperHandleThickness`: wire diameter of the helper loop, present only
   *   with the helper handle.
   * - `mass`: the whole pan.
   */
  export type Dimension =
    | PrimaryDimension
    | "helperHandleLength"
    | "helperHandleWidth"
    | "helperHandleThickness";

  /** The measurements the pan always has. */
  export type PrimaryDimension =
    | "diameter"
    | "depth"
    | "floorDiameter"
    | "wallThickness"
    | "handleLength"
    | "handleRise"
    | "handleWidth"
    | "handleThickness"
    | "mass";

  /** Every measurement of the skillet. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    FRYING_PAN_UNITS;

  /** No dimension has a measured range; the author states every value. */
  export const BANDS: Readonly<Record<never, IAutoMovieModelBand>> =
    FRYING_PAN_BANDS;

  /**
   * One skillet layout for display and for callers without a measured pan. Its
   * sizes are estimates that an author can state over. Pass it, or your own, to
   * {@link create}.
   */
  export const REFERENCE: Readonly<Record<PrimaryDimension, number>> =
    FRYING_PAN_REFERENCE;

  /** The short loop handle opposite the long handle. */
  export interface IHelperHandle {
    /** Overall reach of the loop beyond the pan wall, metres. */
    length: number;

    /** Clear width across the loop, metres. */
    width: number;

    /** Wire diameter of the loop, metres. */
    thickness: number;
  }

  /** Source location, optional scene ID, authored dimensions and the helper handle. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Record<PrimaryDimension, number> {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `fryingPan`. */
    id?: string;

    /** Adds the short helper loop opposite the long handle. Absent, none. */
    helperHandle?: IHelperHandle;

    /** What differs from {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Where the pan's handles are fixed. */
  export interface IBuild {
    /** The share of the long handle that its metal tang takes. */
    tang: number;

    /** Width of the tang, of the handle's. */
    tangWidth: number;

    /** Thickness of the tang, of the handle's. */
    tangThickness: number;

    /** How far the handle rounds off at its tang and at its far end, of its thickness. */
    ends: { tang: number; tip: number };

    /** Height of the long handle's root, a share of `depth`. */
    root: number;

    /** The bracket's lower and upper end on the wall, shares of `depth`. */
    bracket: { from: number; to: number };

    /** How thick the bracket is, in thicknesses of the wall. */
    bracketDepth: number;

    /** Height of the helper loop, a share of `depth`. */
    helper: number;

    /**
     * Breadth of the hand that is to hold the handle beyond its tang, metres. A shorter
     * handle is told; absent, no hand is compared.
     */
    hold?: number;
  }

  /** The stock places. They are estimates that an author can state over. */
  export const BUILD: Readonly<IBuild> = FRYING_PAN_BUILD;

  /**
   * What of a pan has a color of its own:
   *
   * - `pan`: the floor and the wall.
   * - `handle`: the long handle.
   * - `fitting`: the bracket, the tang and the helper loop.
   */
  export type Colored = "pan" | "handle" | "fitting";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = FRYING_PAN_COLORS;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, helper handle, matter and mass of a skillet. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<PrimaryDimension, "mass">, PartMeasure>>> {
    /** Adds the short loop opposite the long handle. Absent, none. */
    readonly helperHandle?: Readonly<Record<keyof IHelperHandle, PartMeasure>>;

    /** What the pan is made of; aluminium when absent. */
    readonly matter?: IObjectPart.Matter;

    /** Mass, kilograms. Absent, the {@link REFERENCE} has its own and any other pan weighs by its matter. */
    readonly kg?: number;

    /** The colors that differ from those of its matters, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a skillet standing on the origin, its long handle rising toward `+Z`.
   *
   * It has `rest`, `inside`, `mouth`, `edge`, `grip` along the handle and, on a helper handle,
   * `helperGrip`.
   *
   * @param params What differs from the reference.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareFryingPanPart(params, REFERENCE, BUILD);
  }
}
