import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLine,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { LUNGE_WHIP_BUILD } from "../../../internal/tack/LUNGE_WHIP_BUILD";
import { LUNGE_WHIP_COLORS } from "../../../internal/tack/LUNGE_WHIP_COLORS";
import { declareLungeWhip } from "../../../internal/tack/declareLungeWhip";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { declareLungeWhipPart } from "../../../internal/animal-parts/declareLungeWhipPart";

/** The whip a handler points at a lunged equid's quarters. */
export namespace AutoMovieArchetypeLungeWhip {
  /**
   * A lunge whip: a handle from the butt at the origin, a long stock up `+Y`,
   * and a lash with its popper from the stock's tip.
   *
   * `grip` is the handle's middle on its surface, its line along the shaft,
   * where the whip hand closes. At rest the lash is gathered: it lies folded
   * back beside the stock's end. With a measured `matter` it is a cord that falls
   * and swings from the tip. Otherwise `lash`, `lashEnd` and `popper` open its
   * folds, and at the end of all three it runs straight on from the tip. High `detail`
   * binds the handle, tapers the stock and a stiff lash, and knots the popper.
   *
   * @param params The model's id and its own sizes.
   * @returns The shaft and grip declaration.
   */
  export function create(
    params: AutoMovieArchetypeLungeWhip.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLungeWhip.Affordance,
    AutoMovieArchetypeLungeWhip.Dimension
  > {
    return declareLungeWhip(params);
  }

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
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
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
