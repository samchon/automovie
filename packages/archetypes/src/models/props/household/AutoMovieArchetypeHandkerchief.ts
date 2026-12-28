import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { HANDKERCHIEF_COLOR } from "../../../internal/handkerchief/HANDKERCHIEF_COLOR";
import { HANDKERCHIEF_REFERENCE } from "../../../internal/handkerchief/HANDKERCHIEF_REFERENCE";
import { HANDKERCHIEF_UNITS } from "../../../internal/handkerchief/HANDKERCHIEF_UNITS";
import { createHandkerchiefArchetype } from "../../../internal/handkerchief/createHandkerchiefArchetype";
import { declareHandkerchiefPart } from "../../../internal/household-parts/declareHandkerchiefPart";

/** Declares a square handkerchief. */
export namespace AutoMovieArchetypeHandkerchief {
  /**
   * Declare a handkerchief lying centred on the floor at Y zero.
   *
   * It is folded in half three times, so that eight layers
   * lie a quarter of the side wide along `X` and half the side deep along `Z`,
   * the first fold toward `-Z` and the free edges toward `+Z`. The channel
   * `opened` from 0 to 1 unfolds it panel by panel into the flat square, whose
   * bottom layer stays where it lies.
   *
   * With a measured `sheet` it is the whole square instead, the one limp part `panel`
   * that hangs from where it is held.
   *
   * @param params Source location, optional scene ID and the cloth's dimensions.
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
   * - `grip`: a pinch of a folded cloth's free `+Z` edge.
   * - `middlePinch`: the opened square gathered at its middle from above. A limp cloth
   *   is held there.
   * - `cornerPinch`: a pinch of the free `+X`, `+Z` corner, for drawing it out of
   *   a pocket or waving it.
   * - `pocketFold`: a folded cloth's `-Z` fold, the edge that goes into a pocket
   *   first, facing out.
   * - `quarterFold`, `quarterFoldOver`, `halfFold`, `lengthFold1` to `lengthFold4`:
   *   the folds of a folded cloth in the order in which `opened` turns them.
   *
   * The other places of a folded cloth are those of its packet.
   */
  export type Affordance =
    | "centerDab"
    | "grip"
    | "middlePinch"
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
   */
  export const REFERENCE: Readonly<ICloth> = HANDKERCHIEF_REFERENCE;

  /** Source location, optional scene ID and cloth. */
  export interface IParams extends ICloth {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `handkerchief`. */
    id?: string;

    /** Colour of the cloth, as `#rrggbb`; {@link COLOR} when absent. */
    color?: string;

    /**
     * What was measured of the cloth, its warp along `Z`. With it the cloth is a limp
     * sheet that starts open and hangs from what holds it; without it, stiff panels on
     * their folds.
     */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  }

  /** A size of a part in metres or kg/m², or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a handkerchief is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<keyof ICloth, PartMeasure>>> {
    /** Colour of the cloth, as `#rrggbb`; {@link COLOR} when absent. */
    readonly color?: string;

    /** What was measured of the cloth; folded in eighths when absent. */
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  }

  /**
   * Declare a square handkerchief folded in eighths with unfolding control `opened`,
   * or one flat limp square when `sheet` is supplied.
   *
   * @param params What differs from {@link REFERENCE}.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareHandkerchiefPart(params, REFERENCE);
  }
}
