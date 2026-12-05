import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { CONSOLE_DATA_WINSTED } from "../internal/table-geometry/CONSOLE_DATA_WINSTED";

import { createConsoleArchetype } from "../internal/table-geometry/createConsoleArchetype";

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
   * @returns The work `surface` and its front `edge` along X.
   * @throws {AutoMovieArchetypeRefusal} If size or a fixed option is
   *   inadmissible.
   */
  export function create(
    params: AutoMovieArchetypeConsole.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype<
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
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    width: "m",
    height: "m",
    mass: "kg",
  };

  /** Catalogue width options in inches for an E-SOC base console. */
  export type Size = "48in" | "60in" | "72in";

  /**
   * Converts the 48, 60 and 72 inch options to widths in metres. The 48 inch
   * model is the first entry.
   */
  export const SIZES: Readonly<
    Record<Size, Readonly<Partial<Record<Dimension, number>>>>
  > = {
    "48in": { width: 48 * AutoMovieArchetypeUnits.INCH },
    "60in": { width: 60 * AutoMovieArchetypeUnits.INCH },
    "72in": { width: 72 * AutoMovieArchetypeUnits.INCH },
  };

  /** Optional scene ID, catalogue width option, fixed height and fixed mass. */
  export interface IParams extends Partial<
    Record<Exclude<Dimension, "width">, number>
  > {
    /** Catalogue width choice. Defaults to `48in` without a seed. */
    size?: Size;

    /** Scene object ID, defaulting to `console`. */
    id?: string;
  }

  /** Admitted height and mass intervals. Width comes from the selected size. */
  export const BANDS: Readonly<
    Record<Exclude<Dimension, "width">, IAutoMovieArchetypeBand>
  > = {
    height: AutoMovieArchetypeBand.metres(
      (28 + 9 / 16) * AutoMovieArchetypeUnits.INCH,
      29 * AutoMovieArchetypeUnits.INCH,
      CONSOLE_DATA_WINSTED,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      60,
      110,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  };
}
