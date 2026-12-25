import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { EQUINE_HOBBLE_BUILD } from "../../../internal/equine-equipment/EQUINE_HOBBLE_BUILD";
import { EQUINE_HOBBLE_COLORS } from "../../../internal/equine-equipment/EQUINE_HOBBLE_COLORS";
import { declareHobble } from "../../../internal/equine-equipment/declareHobble";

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
   * closer. Its own sizes are `build`.
   *
   * @param fit The cannon radius, strap length and optional scene id.
   * @returns The hobble declaration with its cuff clearance requirement.
   */
  export function create(
    fit: AutoMovieArchetypeHobble.IFit,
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
      | [fit: AutoMovieArchetypeHobble.IFit]
      | [cannon: number, params: AutoMovieArchetypeHobble.IParams]
  ): IAutoMovieModelDeclaration<
    never,
    AutoMovieArchetypeHobble.Dimension
  > {
    return args.length === 1
      ? declareHobble(args[0].cannon, args[0])
      : declareHobble(args[0], args[1]);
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
  export const BUILD: Readonly<IBuild> = EQUINE_HOBBLE_BUILD;

  /** The parts that have a color of their own: both cuffs, and the strap between them. */
  export type Colored = "cuff" | "strap";

  /** The authored colors of a hobble whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = EQUINE_HOBBLE_COLORS;

  /** One saved fitting, including the equid's cannon radius in metres. */
  export interface IFit extends IParams {
    /** The cannon radius the cuffs close round, in metres. */
    cannon: number;
  }

  /** The strap's length between the cuffs and the model's scene id. */
  export interface IParams {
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
}
