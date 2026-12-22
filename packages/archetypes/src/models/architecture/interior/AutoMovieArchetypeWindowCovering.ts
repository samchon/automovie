import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { WINDOW_COVERING_BANDS } from "../../../internal/window-covering/WINDOW_COVERING_BANDS";
import { WINDOW_COVERING_REFERENCE } from "../../../internal/window-covering/WINDOW_COVERING_REFERENCE";
import { WINDOW_COVERING_UNITS } from "../../../internal/window-covering/WINDOW_COVERING_UNITS";
import { createWindowCoveringArchetype } from "../../../internal/window-covering/createWindowCoveringArchetype";

/** Declares a pleated two-panel curtain on a rod or a venetian blind. */
export namespace AutoMovieArchetypeWindowCovering {
  /**
   * Declare a curtain or a blind in its rest pose, hung at `mountHeight` above
   * the floor with the cloth or slats spanning `X`, facing `+Z`.
   *
   * The curtain rests closed, its two pleated panels meeting at the middle; the
   * model's left panel hangs toward `+X`. Each panel hangs from rings on the
   * rod, and its flat pleat faces turn on them and keep their width, so the
   * panel gathers into deeper pleats as it is drawn. The free swing and the
   * soft folds of loose cloth are not stated.
   *
   * The blind rests lowered with its slats level, its tilt wand toward `+X` and
   * its lift cord toward `-X`. Raise it with the slats level, since they stack
   * on one another.
   *
   * @param params Source location, required `kind`, optional scene ID and the
   *   authored measurements of that kind.
   * @param seed Optional seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeWindowCovering.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWindowCovering.Affordance,
    AutoMovieArchetypeWindowCovering.Dimension
  > {
    return createWindowCoveringArchetype(params, seed);
  }

  /**
   * Contact places and articulations of the window coverings:
   *
   * - `track`: the slider of a curtain's left leading edge toward `+X`, by up
   *   to `drawTravel` metres. `trackRight` follows it toward `-X`.
   * - `leftRing1`, `rightRing1` and so on: the sliders of the other rings, from
   *   the leading edge outward, which follow `track`. The outermost ring of
   *   each panel is fixed.
   * - `leftPleat0`, `rightPleat0` and so on: the pleat faces' turns on their
   *   rings, which follow `track`.
   * - `leftDrawEdge`, `rightDrawEdge`: the leading edges of the two curtain
   *   panels, pinched to draw them.
   * - `wand`: the curtain's draw wand, hanging from the left leading edge.
   * - `lift`: the slider of the blind's bottom bar upward, in metres, until the
   *   slats lie stacked below the head rail.
   * - `slatLift0` and so on: the slats' sliders from the lowest slat up, each
   *   carried along by `lift` once the stack below reaches the slat.
   * - `cordPull`: the slider of the lift cord's tassel downward, which moves as
   *   far as `lift` rises. A state names either of the two.
   * - `slatTilt`: the blind's tilt wand turned about its own axis either way,
   *   in degrees; `slat0` and so on turn each slat with it about its own long
   *   axis.
   * - `tiltWand`: the blind's tilt wand.
   * - `liftCord`: the tassel at the end of the blind's lift cord, pulled down
   *   to raise the slats.
   * - `bottomBar`: the front of the blind's bottom bar.
   */
  export type Affordance =
    | "track"
    | "trackRight"
    | `${"left" | "right"}${"Ring" | "Pleat"}${number}`
    | "leftDrawEdge"
    | "rightDrawEdge"
    | "wand"
    | "lift"
    | "cordPull"
    | "slatTilt"
    | `slat${number}`
    | `slatLift${number}`
    | "tiltWand"
    | "liftCord"
    | "bottomBar";

  /**
   * Measurements of a curtain, in metres: rod `width`, panel `drop`, the rod's
   * `mountHeight` above the floor and `wallGap` before the wall, the
   * `panelWidth` each closed panel covers with its flat leading `hemWidth`,
   * the closed pleats' `pleatDepth`, the cloth's thickness, the rod diameter,
   * the way `drawTravel` each leading edge draws and the wand.
   */
  export type CurtainDimension =
    | "width"
    | "drop"
    | "mountHeight"
    | "wallGap"
    | "panelWidth"
    | "hemWidth"
    | "pleatDepth"
    | "panelThickness"
    | "rodDiameter"
    | "drawTravel"
    | "wandLength"
    | "wandDiameter";

  /**
   * Measurements of a venetian blind, in metres except the whole number
   * `slatCount` and `tiltTravel` in degrees: `width`, lowered `drop`, head rail
   * top height `mountHeight`, head rail, slats with the `stackPitch` each takes
   * up when raised, bottom bar, tilt wand, and the lift cord with its tassel.
   */
  export type BlindsDimension =
    | "width"
    | "drop"
    | "mountHeight"
    | "headHeight"
    | "headDepth"
    | "slatCount"
    | "slatDepth"
    | "slatThickness"
    | "stackPitch"
    | "bottomHeight"
    | "tiltTravel"
    | "wandLength"
    | "wandDiameter"
    | "cordLength"
    | "cordDiameter"
    | "tasselLength"
    | "tasselDiameter";

  /** Every measurement of both kinds, plus `mass` in kilograms. */
  export type Dimension = CurtainDimension | BlindsDimension | "mass";

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    WINDOW_COVERING_UNITS;

  /** Authored layout of a curtain. */
  export interface ICurtainParams extends Record<CurtainDimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Selects the two-panel curtain. */
    kind: "curtain";

    /** Mass in kilograms. */
    mass: number;

    /** Scene object ID, defaulting to `windowCovering`. */
    id?: string;
  }

  /** Authored layout of a venetian blind. */
  export interface IBlindsParams extends Record<BlindsDimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Selects the venetian blind. */
    kind: "blinds";

    /** Mass in kilograms. */
    mass: number;

    /** Scene object ID, defaulting to `windowCovering`. */
    id?: string;
  }

  /** Source location, required kind and the authored layout of that kind. */
  export type IParams = ICurtainParams | IBlindsParams;

  /**
   * The kinds of window covering:
   *
   * - `curtain`: two pleated panels drawn along a rod.
   * - `blinds`: a venetian blind with slats that tilt and rise.
   */
  export type Kind = "curtain" | "blinds";

  /** Lists the kind values accepted by `create`. */
  export const KINDS: readonly Kind[] = ["curtain", "blinds"];

  /** No kind has a sourced sampling range. */
  export const BANDS: Readonly<{
    curtain: Readonly<Partial<Record<CurtainDimension, IAutoMovieModelBand>>>;
    blinds: Readonly<Partial<Record<BlindsDimension, IAutoMovieModelBand>>>;
  }> = WINDOW_COVERING_BANDS;

  /**
   * One authored layout for each kind for display and for callers without a
   * measured product. No product was measured for it. Pass it, or your own, to
   * {@link create}.
   */
  export const REFERENCE: Readonly<{
    curtain: Readonly<Record<CurtainDimension | "mass", number>>;
    blinds: Readonly<Record<BlindsDimension | "mass", number>>;
  }> = WINDOW_COVERING_REFERENCE;
}
