import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { HOBBLE_BUILD } from "../../../internal/tack/HOBBLE_BUILD";
import { HOBBLE_COLORS } from "../../../internal/tack/HOBBLE_COLORS";
import { declareHobble } from "../../../internal/tack/declareHobble";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { declareHobblePart } from "../../../internal/animal-parts/declareHobblePart";

/** A fore hobble fitted to one equid's cannons. */
export namespace AutoMovieArchetypeHobble {
  /**
   * A fore hobble: a cuff round each foreleg's cannon and a strap between them.
   *
   * Each cuff is a short ring round the cannon along the leg's axis (`+Y`), the
   * leather outside the cannon. At rest the cuffs' middles stand the strap's
   * length apart along `+X`, the left at `+X`. The strap is a line from the
   * inner side of one cuff to the inner side of the other, so it is drawn tight
   * when the middles stand that length apart and hangs slack when they stand
   * closer. Its own sizes are `build`. High `detail` pads the cuffs under the straps
   * that close them.
   *
   * @param fit The cannon radius, strap length and optional scene id.
   * @returns The hobble declaration with its cuff clearance requirement.
   */
  export function create(
    fit: AutoMovieArchetypeHobble.IFit,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    never,
    AutoMovieArchetypeHobble.Dimension
  >;

  /** Fit a hobble from a separately supplied cannon radius. */
  export function create(
    cannon: number,
    params: AutoMovieArchetypeHobble.IParams,
  ): IAutoMovieModelDeclaration<
    never,
    AutoMovieArchetypeHobble.Dimension
  >;

  export function create(
    ...args:
      | [fit: AutoMovieArchetypeHobble.IFit, seed?: number]
      | [cannon: number, params: AutoMovieArchetypeHobble.IParams]
  ): IAutoMovieModelDeclaration<
    never,
    AutoMovieArchetypeHobble.Dimension
  > {
    return typeof args[0] === "number"
      ? declareHobble(args[0], args[1] as AutoMovieArchetypeHobble.IParams)
      : declareHobble(args[0].cannon, args[0]);
  }

  /** The measures a hobble is fitted to, metres. */
  export type Dimension = "cannon" | "strap" | "cuffDiameter";

  /** What the hobble is made of. */
  export interface IBuild {
    /** A cuff's width along the leg and its leather's thickness, metres. */
    width: number;
    thickness: number;
    /** The strap's radius, metres. */
    cord: number;
    /** Kilograms. */
    mass: number;
  }

  /** The stock sizes. They are estimates that an author can state over. */
  export const BUILD: Readonly<IBuild> = HOBBLE_BUILD;

  /** The parts that have a color of their own: both cuffs, and the strap between them. */
  export type Colored = "cuff" | "strap";

  /** The authored colors of a hobble whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = HOBBLE_COLORS;

  /** One saved fitting, including the equid's cannon radius in metres. */
  export interface IFit extends IParams {
    /** The cannon radius the cuffs close round, in metres. */
    cannon: number;
  }

  /** The strap's length between the cuffs and the model's scene id. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    readonly location?: IAutoMovieCompilerLocation;
    /**
     * The most the cuffs' middles stand apart, metres, greater than the two
     * cuffs are wide.
     */
    strap: number;

    /** The model's id, unique in a scene; `hobble` when absent. */
    id?: string;

    /** Sizes in place of those of `BUILD`. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Reference cannon radius and strap length in metres. */
  export const REFERENCE = { cannon: 0.03, strap: 0.35 } as const;

  /** Parameters for the pure declarative hobble part template. */
  export interface IPartParams {
    readonly cannon?: PartMeasure;
    readonly strap?: PartMeasure;
    readonly cuffWidth?: PartMeasure;
    readonly cuffThickness?: PartMeasure;
    readonly cordRadius?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly material?: string;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Declare a pure composable fore-hobble assembly with left/right cannon cuffs and strap. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareHobblePart(params);
  }
}
