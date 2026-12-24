import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration, AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { WINDOW_BANDS } from "../../../internal/building-openings/WINDOW_BANDS";
import { WINDOW_BUILD } from "../../../internal/building-openings/WINDOW_BUILD";
import { WINDOW_UNITS } from "../../../internal/building-openings/WINDOW_UNITS";
import { createWindowArchetype } from "../../../internal/building-openings/createWindowArchetype";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";

/** Constructs a composite window with a movable glazed sash and fixed sill. */
export namespace AutoMovieArchetypeWindow {
  /**
   * The kinds of window sash:
   *
   * - `casement`: a hinged casement turning about its right edge.
   * - `hung`: a lower sash sliding up over a fixed upper one.
   * - `sliding`: the `+X` sash sliding along `-X` over a fixed one.
   */
  export type Kind = "casement" | "hung" | "sliding";

  /**
   * Movable `sash`, its riding `handle`, fixed `sill` ledge and fixed frame
   * `aperture`, the whole opening with every sash in it.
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

    /** What the window is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /**
     * Optional finite positive scene-specific parameter for simulated pane
     * fracture, in joules.
     *
     * @exclusiveMinimum 0
     */
    fractureEnergy?: number;
  }

  /** What a window is made to, metres. */
  export interface IBuild {
    /** The face width of a sash's rails and stiles. */
    rail: number;

    /** The depth of a sash. */
    depth: number;

    /** The thickness of the glass. */
    pane: number;

    /** The depth of the wall and the frame. */
    wall: number;

    /** The face width of the frame round the opening. */
    frame: number;

    /** The bar a hand opens the sash by. */
    handle: IHandle;

    /** Colour of the frame and the sashes, as `#rrggbb`. */
    frameColor: string;

    /** Colour of the glass, as `#rrggbb`. */
    glassColor: string;

    /** Colour of the handle, as `#rrggbb`. */
    handleColor: string;
  }

  /** A sash's bar, metres. */
  export interface IHandle {
    /** Its radius. */
    radius: number;

    /** Its length. */
    length: number;

    /** Its middle from the edge of a casement or a sliding sash. */
    inset: number;

    /** Its height above the sill on a hung sash. */
    rise: number;

    /** From the sash's face out to its axis. */
    stand: number;

    /** The radius of the two mounts that hold it. */
    mount: number;
  }

  /** The build a window takes where the author states none. */
  export const BUILD: Readonly<IBuild> = WINDOW_BUILD;

  /**
   * Build a casement, hung or sliding window above its floor-level base.
   *
   * A casement turns about its right edge on the `-Y` hinge axis. A hung sash
   * slides along `+Y`, and a sliding sash moves along `-X`, each on a track
   * before the fixed sash's and at most until the two lie one over the other. The
   * `handle`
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
  export const KINDS: readonly Kind[] = kindsOf<Kind>({ casement: true, hung: true, sliding: true });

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
