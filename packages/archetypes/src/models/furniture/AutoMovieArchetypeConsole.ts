import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { CONSOLE_COLORS } from "../../internal/table-geometry/CONSOLE_COLORS";
import { CONSOLE_REFERENCE } from "../../internal/table-geometry/CONSOLE_REFERENCE";
import { CONSOLE_SIZES } from "../../internal/table-geometry/CONSOLE_SIZES";
import { CONSOLE_UNITS } from "../../internal/table-geometry/CONSOLE_UNITS";
import { createConsoleArchetype } from "../../internal/table-geometry/createConsoleArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** A control console: a work surface before a hollow equipment bay. */
export namespace AutoMovieArchetypeConsole {
  /**
   * Declares a console with two end panels and an equipment bay behind them.
   *
   * The back is at model Z zero. The operator's work surface is on the `+Z`
   * side, `reach` deep.
   *
   * @example
   *   const desk = AutoMovieArchetypeConsole.create({
   *     location,
   *     size: "specimen",
   *     width: 2.1,
   *     mass: 110,
   *   });
   *
   * @param params The mass, a listed or an own width and any other size.
   * @param seed Numeric seed for an omitted `size`. Without it an omitted one is
   *   reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeConsole.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeConsole.Affordance,
    AutoMovieArchetypeConsole.Dimension
  > {
    return createConsoleArchetype(params, seed);
  }

  /**
   * `top` is centred over the working slab. `edge` is its `+Z` edge along
   * X.
   */
  export type Affordance = "top" | "edge";

  /**
   * The console's dimensions, metres unless stated:
   *
   * - `width`, `height`, `depth`: the whole console along X, Y and Z.
   * - `reach`: the depth of the work surface before the bay.
   * - `slab`: the work surface's thickness.
   * - `panel`: an end panel's thickness.
   * - `sheet`: the wall of the hollow bay.
   * - `mass`: the empty console, kilograms.
   */
  export type Dimension =
    | "width"
    | "height"
    | "depth"
    | "reach"
    | "slab"
    | "panel"
    | "sheet"
    | "mass";

  /**
   * The parts that have a color of their own:
   *
   * - `surface`: the work surface.
   * - `panels`: the two end panels.
   * - `bay`: the equipment bay.
   */
  export type Colored = "surface" | "panels" | "bay";

  /** The authored colors of a console whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = CONSOLE_COLORS;

  /** Metres for every size, kilograms for the mass. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    CONSOLE_UNITS;

  /** The widths of an E-SOC base console in inches, or one the author states. */
  export type Size = keyof typeof CONSOLE_SIZES | "specimen";

  /** Converts the 48, 60 and 72 inch options to widths in metres. */
  export const SIZES: Readonly<
    Record<
      Exclude<Size, "specimen">,
      Readonly<Partial<Record<Dimension, number>>>
    >
  > = CONSOLE_SIZES;

  /** Source location, required mass, width option and any other size. */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** Empty control console mass, kilograms. */
    mass: number;

    /**
     * Width choice, required without a seed. A `specimen` states its own
     * `width`, which a listed one fixes.
     */
    size?: Size;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Scene object ID, defaulting to `console`. */
    id?: string;
  }

  /** The sizes a console has until its author states others. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    ...CONSOLE_REFERENCE,
    mass: 85,
  };

  /**
   * The names a caller may choose from, by the parameter that takes them. A `specimen`,
   * of which the author states the sizes, is not among them.
   */
  export const CHOICES = {
    size: kindsOf<Exclude<Size, "specimen">>({
      "48in": true,
      "60in": true,
      "72in": true,
    }),
  } as const;
}
