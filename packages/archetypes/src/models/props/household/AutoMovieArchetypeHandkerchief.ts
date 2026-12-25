import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { HANDKERCHIEF_COLOR } from "../../../internal/handkerchief/HANDKERCHIEF_COLOR";
import { HANDKERCHIEF_UNITS } from "../../../internal/handkerchief/HANDKERCHIEF_UNITS";
import { createHandkerchiefArchetype } from "../../../internal/handkerchief/createHandkerchiefArchetype";

/** Declares a square handkerchief. */
export namespace AutoMovieArchetypeHandkerchief {
  /**
   * Declare a handkerchief lying centred on the floor at Y zero.
   *
   * A `folded` handkerchief is folded in half three times, so that eight layers
   * lie a quarter of the side wide along `X` and half the side deep along `Z`,
   * the first fold toward `-Z` and the free edges toward `+Z`. The channel
   * `opened` from 0 to 1 unfolds it panel by panel into the flat square, whose
   * bottom layer stays where it lies. A `draped` one
   * is opened flat at its full side as the one part `panel`; how it hangs from
   * what holds it is the engine's work, which reads that part and the
   * dimensions `width`, `length`, `thickness` and `arealMass`.
   *
   * @param params Source location, optional scene ID, the state and the cloth's
   *   dimensions.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeHandkerchief.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHandkerchief.Affordance,
    AutoMovieArchetypeHandkerchief.Dimension
  > {
    return createHandkerchiefArchetype(params, seed);
  }

  /**
   * Places of the cloth:
   *
   * - `centerDab`: the middle of the upper face, for dabbing.
   * - `grip`: a pinch of a folded cloth's free `+Z` edge, or of an opened one
   *   gathered at its middle from above.
   * - `cornerPinch`: a pinch of the free `+X`, `+Z` corner, for drawing it out of
   *   a pocket or waving it.
   * - `pocketFold`: a folded cloth's `-Z` fold, the edge that goes into a pocket
   *   first, facing out.
   * - `quarterFold`, `quarterFoldOver`, `halfFold`, `lengthFold1` to `lengthFold4`:
   *   the folds of a folded cloth in the order in which `opened` turns them.
   *
   * The places of a folded cloth are those of its packet.
   */
  export type Affordance =
    | "centerDab"
    | "grip"
    | "cornerPinch"
    | "pocketFold"
    | "quarterFold"
    | "quarterFoldOver"
    | "halfFold"
    | "lengthFold1"
    | "lengthFold2"
    | "lengthFold3"
    | "lengthFold4";

  /**
   * Measurements of the model:
   *
   * - `width`, `length`: the opened square's one side along `X` and `Z`, metres.
   * - `thickness`: one layer of cloth, metres.
   * - `arealMass`: mass per square metre of cloth, `kg/m2`.
   */
  export type Dimension = "width" | "length" | "thickness" | "arealMass";

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HANDKERCHIEF_UNITS;

  /** No dimension has a measured range; the author states every value. */
  export const BANDS: Readonly<Record<never, IAutoMovieModelBand>> = {};

  /** The authored color of the cloth, a linen white. */
  export const COLOR: string = HANDKERCHIEF_COLOR;

  /** What the author states of the cloth. */
  export interface ICloth {
    /** The opened square's side, metres. */
    sideLength: number;

    /** One layer of cloth, metres. */
    thickness: number;

    /** Mass per square metre of cloth, `kg/m2`. */
    arealMass: number;
  }

  /**
   * One cotton square for display and for callers without a measured one. Pass
   * it, or your own, to {@link create}. The thickness is an estimate.
   *
   * @reference Indian Standard IS 1939-1975, Specification for Handloom Cotton
   *   Handkerchiefs, https://law.resource.org/pub/in/bis/S12/is.1939.1975.pdf:
   *   38 x 38 cm, the smallest size of Table 2. The mass is that of variety 1 in
   *   Table 1, 1,700 threads of 30 g per kilometre in a metre each way,
   *   uncrimped.
   */
  export const REFERENCE: Readonly<ICloth & Pick<IParams, "state">> = {
    state: "folded",
    sideLength: 0.38,
    thickness: 0.0004,
    arealMass: 0.102,
  };

  /** Source location, optional scene ID, state and cloth. */
  export interface IParams extends ICloth {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `handkerchief`. */
    id?: string;

    /** Folded in eighths, or opened flat for the engine to drape. */
    state: "folded" | "draped";

    /** Colour of the cloth, as `#rrggbb`; {@link COLOR} when absent. */
    color?: string;

    /**
     * What was measured of the cloth, its warp along `Z`. With it a `draped` one is
     * a limp sheet that hangs from what holds it; without it, a stiff panel. The
     * folded packet stays stiff.
     */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    state: kindsOf<IParams["state"]>({
      folded: true,
      draped: true,
    }),
  } as const;
}
