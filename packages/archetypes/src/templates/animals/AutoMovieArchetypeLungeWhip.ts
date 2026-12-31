import type { IAutoMovieCompilerLocation, IAutoMovieModelLine, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import { LUNGE_WHIP_BUILD } from "../../internal/templates/equid/tack/LUNGE_WHIP_BUILD";
import { LUNGE_WHIP_COLORS } from "../../internal/templates/equid/tack/LUNGE_WHIP_COLORS";
import type { PartMeasure } from "../../internal/templates/equid/animal-parts/PartMeasure";
import { declareLungeWhipPart } from "../../internal/templates/equid/animal-parts/declareLungeWhipPart";

/** The whip a handler points at a lunged equid's quarters. */
export namespace AutoMovieArchetypeLungeWhip {

  /**
   * The contact `grip`, the handle a hand closes on; `tip`, where the lash is fast;
   * and the hinges of a lash without `matter`, in degrees from gathered: `lash` at
   * the stock's tip, `lashEnd` at the lash's middle and `popper` at its end.
   */
  export type Affordance = "grip" | "tip" | "lash" | "lashEnd" | "popper";

  /** The whip's lengths, metres. */
  export type Dimension = "handle" | "shaft" | "lash" | "popper";

  /** What the whip is made of; metres, and kilograms for `mass`. */
  export interface IBuild extends Record<Dimension, number> {
    /** From the butt to the stock's tip. */
    shaft: number;

    /** From the stock's tip to the popper. */
    lash: number;

    /** The thin end of the lash. */
    popper: number;

    /** The held length up from the butt. */
    handle: number;
    handleRadius: number;
    stockRadius: number;
    lashRadius: number;
    popperRadius: number;
    mass: number;
  }

  /** The stock sizes: a listed shaft, lash and popper, the rest estimated. */
  export const BUILD: Readonly<IBuild> = LUNGE_WHIP_BUILD;

  /** The parts that have a color of their own. */
  export type Colored = "handle" | "stock" | "lash" | "popper";

  /** The authored colors of a lunge whip whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = LUNGE_WHIP_COLORS;

  /** The model's scene id and its own sizes. */
  export interface IParams {
    readonly detail?: "low" | "high";
    readonly location?: IAutoMovieCompilerLocation;
    /** The model's id, unique in a scene; `lungeWhip` when absent. */
    id?: string;

    /** Sizes in place of those of `BUILD`. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** The measured cord of the lash; without it the lash is stiff and hinged. */
    matter?: IAutoMovieModelLine.IMatter;
  }

  /** Parameters for the pure declarative lunge whip part template. */
  export interface IPartParams {
    readonly handle?: PartMeasure;
    readonly shaft?: PartMeasure;
    readonly lash?: PartMeasure;
    readonly popper?: PartMeasure;
    readonly handleRadius?: PartMeasure;
    readonly stockRadius?: PartMeasure;
    readonly lashRadius?: PartMeasure;
    readonly popperRadius?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly material?: string;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Declare a pure composable lunge whip assembly with handle, stock and folding hinged lash. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareLungeWhipPart(params);
  }
}
