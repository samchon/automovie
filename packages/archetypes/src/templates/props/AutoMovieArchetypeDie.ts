import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { DIE_COLORS } from "../../internal/templates/props-equipment/legacy/handheld-accessories/DIE_COLORS";
import type { TabletopStackContact } from "../../internal/templates/props-equipment/legacy/handheld-accessories/TabletopStackContact";

import { declareDiePart } from "../../internal/templates/props-equipment/legacy/table-prop-parts/declareDiePart";


export namespace AutoMovieArchetypeDie {
  /** Detail level shared by this template's authored parameter records. */
  interface IDetailOptions {
    readonly detail?: "low" | "high";
  }
/**
   * The die as a composable part, the common die where the author states no other.
   *
   * It rests as {@link create} lays it, one up, and fingers take it across its side. Its port
   * `top` carries another die. The bevel and the pips take their share of the side unless they
   * are stated, and only a stated mass holds for another side; the rest weigh as acrylic.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareDiePart(params, REFERENCE);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from the common die, metres. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Mass of the die, kilograms. */
    readonly kg?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * The affordance ids. The die rests on one face at the origin:
   *
   * - `grip`: the centre of the upper face, a handle the fingertips pinch in a
   *   precision grip across the cube's side, its `+Y` up; any turn about it is
   *   the same grasp.
   * - `base`: the resting face's centre at the origin, an unrotated socket set
   *   down on a table or on another die's `top`.
   * - `top`: the upper face's centre, one side up, an unrotated socket another
   *   die stacks on.
   */
  export type Affordance = TabletopStackContact;

  /**
   * Metres, and the whole `mass` in kilograms: the cube's `side`, the bevel
   * `edge` cut from its edges, a `pip`'s diameter and the `pipSpacing` from the
   * middle of a face to the next row of pips.
   */
  export type Dimension = "side" | "edge" | "pip" | "pipSpacing" | "mass";

  /** What of a die has a colour of its own. */
  export type Colored = keyof typeof DIE_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = DIE_COLORS;

  /** Mass and sizes of the die. */
  export interface IParams extends IDetailOptions {
    readonly location?: IAutoMovieCompilerLocation;
    /** Mass of this die in kilograms. */
    readonly mass: number;

    /**
     * Sizes in place of the common die's. The bevel and the pips take their
     * share of the side unless they are stated.
     */
    readonly fixed?: Readonly<Partial<Record<Exclude<Dimension, "mass">, number>>>;
    /** Scene object ID, defaulting to `die`. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Reference die mass in kilograms, for display and for callers without a
   * weighed die.
   */
  export const REFERENCE: Readonly<Pick<IParams, "mass">> = {
    mass: 0.005,
  };
}
