import { AutoMovieEngineGravity } from "@automovie/engine";
import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import "../internal/building-access/ADA_RANGES";
import { AutoMovieArchetypeWindowData } from "../internal/building-openings/AutoMovieArchetypeWindowData";

import { createWindowArchetype } from "../internal/building-openings/createWindowArchetype";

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
   */
  export type Dimension =
    | "width"
    | "height"
    | "sillHeight"
    | "handleHeight"
    | "swing"
    | "travel"
    | "mass";

  /**
   * Required sash kind, optional scene ID, applicable measurements and optional
   * pane fracture calibration.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Selects the sash structure, travel axis and applicable bands. */
    kind: Kind;

    /** Scene object ID, defaulting to `window`. */
    id?: string;

    /**
     * Optional finite positive scene-specific parameter for simulated pane
     * fracture, in joules.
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
   * @param seed Numeric seed for omitted measurements. With no seed, the frame
   *   opening is 0.9 metres wide by 1.05 metres high.
   * @returns The window with its sash, moving handle, sill and aperture.
   * @throws {AutoMovieArchetypeRefusal} If a kind, fixed value or fracture
   *   calibration is inadmissible.
   */
  export function create(
    params: AutoMovieArchetypeWindow.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeWindow.Affordance,
    AutoMovieArchetypeWindow.Dimension
  > {
    return createWindowArchetype(params, seed);
  }

  /**
   * Historical pane-test reference energy, in joules. A simulated pane uses the
   * scene's independently authored `fractureEnergy` calibration.
   *
   * @see https://iibec.org/publication-post/on-the-weakening-of-weathered-window-glass-and-its-effect-on-human-impact-resistance-two-fatality-case-studies/
   */
  export const BREAKING: number =
    25 *
    AutoMovieArchetypeUnits.FOOT *
    AutoMovieArchetypeUnits.POUND *
    AutoMovieEngineGravity.STANDARD;

  /** The three accepted sash kinds in casement, hung and sliding order. */
  export const KINDS: readonly Kind[] = ["casement", "hung", "sliding"];

  /** Units used for window sizes, sash motion and assembled mass. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    width: "m",
    height: "m",
    sillHeight: "m",
    handleHeight: "m",
    swing: "degrees",
    travel: "m",
    mass: "kg",
  };

  /**
   * Applicable dimensions by sash kind. Casements draw a swing angle and
   * sliding kinds draw a linear travel.
   */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieArchetypeBand>>>>
  > = {
    casement: {
      ...AutoMovieArchetypeWindowData.SHARED,
      handleHeight: AutoMovieArchetypeWindowData.HANDLE,
      swing: AutoMovieArchetypeBand.of(
        "degrees",
        90,
        90,
        "Truth Hardware Entrygard operator, sash opening out to 90 degrees, specification seen only in search results",
        true,
      ),
    },
    hung: {
      ...AutoMovieArchetypeWindowData.SHARED,
      travel: AutoMovieArchetypeBand.metres(
        0.4,
        0.45,
        "half the opening's height, the run of a single-hung sash, not read at a source",
        true,
      ),
    },
    sliding: {
      ...AutoMovieArchetypeWindowData.SHARED,
      handleHeight: AutoMovieArchetypeWindowData.HANDLE,
      travel: AutoMovieArchetypeBand.metres(
        0.28,
        0.3,
        "half the opening's width, the run of a sliding sash, not read at a source",
        true,
      ),
    },
  };
}
