import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { CONSOLE_BANDS } from "../../internal/table-geometry/CONSOLE_BANDS";
import { CONSOLE_SIZES } from "../../internal/table-geometry/CONSOLE_SIZES";
import { CONSOLE_UNITS } from "../../internal/table-geometry/CONSOLE_UNITS";
import { createConsoleArchetype } from "../../internal/table-geometry/createConsoleArchetype";

/** Constructs a Winsted-style control console with a deep front work surface. */
export namespace AutoMovieArchetypeConsole {
  /**
   * Build a console with two end panels and a recessed equipment body.
   *
   * The back is at model Z zero. The operator's work surface is on the `+Z`
   * side and spans 20 inches in depth.
   *
   * @param params Optional size, scene ID, work surface height and mass. The ID
   *   defaults to `console`.
   * @param seed Numeric seed for omitted options. Without it the width is 48
   *   inches and the top is 0.73104375 metres high.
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
   * `surface` is centred over the working slab. `edge` is its `+Z` edge along
   * X.
   */
  export type Affordance = "surface" | "edge";

  /** Catalogue width and working height in metres, and model mass in kilograms. */
  export type Dimension = "width" | "height" | "mass";

  /** Metres for width and height, kilograms for the model mass. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    CONSOLE_UNITS;

  /** Catalogue width options in inches for an E-SOC base console. */
  export type Size = "48in" | "60in" | "72in";

  /**
   * Converts the 48, 60 and 72 inch options to widths in metres. The 48 inch
   * model is the first entry.
   */
  export const SIZES: Readonly<
    Record<Size, Readonly<Partial<Record<Dimension, number>>>>
  > = CONSOLE_SIZES;

  /** Source location, required mass, optional scene ID, catalogue width option and fixed height. */
  export interface IParams extends Partial<
    Record<Exclude<Dimension, "width">, number>
  > {
    /** Where the production declares this model. */
    readonly location: IAutoMovieCompilerLocation;

    /** Empty control console mass, kilograms. */
    mass: number;

    /** Catalogue width choice. Defaults to `48in` without a seed. */
    size?: Size;

    /** Scene object ID, defaulting to `console`. */
    id?: string;
  }

  /** Admitted published height interval. Width comes from the selected size. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> =
    CONSOLE_BANDS;
}
