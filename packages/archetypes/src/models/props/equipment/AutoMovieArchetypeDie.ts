import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { DIE_COLORS } from "../../../internal/handheld-accessories/DIE_COLORS";
import type { TabletopStackContact } from "../../../internal/handheld-accessories/TabletopStackContact";
import { createDieArchetype } from "../../../internal/handheld-accessories/createDieArchetype";
import { drawDie } from "../../../internal/handheld-accessories/drawDie";
import { declareDiePart } from "../../../internal/table-prop-parts/declareDiePart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Constructs a plastic die with its pips, an upper pinch and stacking sockets. */
export namespace AutoMovieArchetypeDie {
  /**
   * Build a six-sided plastic die resting on its lower face at Y zero.
   *
   * The cube spans 0.016 metres on each axis unless `fixed` states another
   * side. Its full side sets the grip aperture at the upper face. At rest the
   * one is up, the two faces `+Z` and the three `+X`; opposite faces add to
   * seven.
   *
   * Use `detail: "high"` to show its edges and corners round instead of cut.
   *
   * @param params Location, mass, optional scene ID and sizes.
   * @returns The die with its pips, its upper pinch and two stacking sockets.
   */
  export function create(
    params: AutoMovieArchetypeDie.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeDie.Affordance,
    AutoMovieArchetypeDie.Dimension
  > {
    const { detail, ...die } = params;
    return dressModel(createDieArchetype(die), detail, [], drawDie);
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
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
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
