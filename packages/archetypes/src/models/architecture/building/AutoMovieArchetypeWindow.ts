import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration, AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { WINDOW_BANDS } from "../../../internal/building-openings/WINDOW_BANDS";
import { WINDOW_UNITS } from "../../../internal/building-openings/WINDOW_UNITS";
import { createWindowArchetype } from "../../../internal/building-openings/createWindowArchetype";

/** Constructs a composite window with a movable glazed sash and fixed sill. */
export namespace AutoMovieArchetypeWindow {
  /**
   * The kinds of window sash:
   *
   * - `casement`: a hinged casement turning about its right edge.
   * - `hung`: a vertically hung sash sliding up.
   * - `sliding`: a horizontally sliding sash moving along `-X`.
   */
  export type Kind = "casement" | "hung" | "sliding";

  /**
   * Movable `sash`, its riding `handle`, fixed `sill` ledge and fixed frame
   * `aperture`.
   */
  export type Affordance = "sash" | "handle" | "sill" | "aperture";

  /**
   * Opening width and height, sill height, applicable handle height and linear
   * travel in metres. `swing` is in degrees and mass in kilograms.
   * `fractureEnergy` is the author's pane calibration in joules, never drawn and
   * present only when given.
   */
  export type Dimension =
    | "width"
    | "height"
    | "sillHeight"
    | "handleHeight"
    | "swing"
    | "travel"
    | "mass"
    | "fractureEnergy";

  /**
   * Required sash kind, optional scene ID, applicable measurements and optional
   * pane fracture calibration.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    readonly location: IAutoMovieCompilerLocation;
    mass: number;
    width: number;
    height: number;
    sillHeight: number;

    /** Selects the sash structure, travel axis and applicable bands. */
    kind: Kind;

    /** Scene object ID, defaulting to `window`. */
    id?: string;

    /**
     * Optional finite positive scene-specific parameter for simulated pane
     * fracture, in joules.
     *
     * @exclusiveMinimum 0
     */
    fractureEnergy?: number;
  }

  /**
   * Build a casement, hung or sliding window above its floor-level base.
   *
   * A casement turns about its right edge on the `-Y` hinge axis. A hung sash
   * slides along `+Y`, and a sliding sash moves along `-X`. The `handle`
   * travels with the sash. The `sill` and `aperture` stay fixed.
   *
   * @param params Required kind, optional scene ID, applicable measurements and
   *   optional simulated pane fracture calibration.
   * @param seed Compiler seed for free measurements and options. Supply all
   *   free inputs when no enclosing seed is available.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeWindow.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWindow.Affordance,
    AutoMovieArchetypeWindow.Dimension
  > {
    return createWindowArchetype(params, seed);
  }

  /** Historical bag-test energy in foot-pounds. Supply pane calibration separately in joules.
   * @see https://iibec.org/publication-post/on-the-weakening-of-weathered-window-glass-and-its-effect-on-human-impact-resistance-two-fatality-case-studies/
   */
  export const BAG_TEST_FOOT_POUNDS: number = 25;

  /** The three accepted sash kinds in casement, hung and sliding order. */
  export const KINDS: readonly Kind[] = ["casement", "hung", "sliding"];

  /** Units used for window sizes, sash motion, assembled mass and pane fracture. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = WINDOW_UNITS;

  /**
   * Applicable dimensions by sash kind. Casements require a swing angle and
   * sliding kinds require linear travel.
   */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = WINDOW_BANDS;
}
