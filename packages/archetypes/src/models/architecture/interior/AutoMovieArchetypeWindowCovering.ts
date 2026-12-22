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

/** Declares a two-panel curtain on a rod or a venetian blind. */
export namespace AutoMovieArchetypeWindowCovering {
  /**
   * Declare a curtain or a blind in its rest pose, hung at `mountHeight` above
   * the floor with the fabric or slats spanning `X`, facing `+Z`. The curtain
   * rests closed with its panels meeting at the middle; the model's left panel
   * stands toward `+X`. The blind's slats rest level, its tilt wand toward `+X`
   * and its lift cord toward `-X`.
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
   * - `track`: the slider of a curtain's left panel toward `+X`, by up to
   *   `drawTravel` metres. `trackRight` follows it toward `-X`.
   * - `leftDrawEdge`, `rightDrawEdge`: the inner edges of the two curtain
   *   panels, pinched to draw them.
   * - `wand`: the curtain's draw wand, hanging from the left panel.
   * - `slatTilt`: the blind's tilt wand turned about its own axis, in degrees;
   *   every slat turns with it about its own long axis.
   * - `tiltWand`: the blind's tilt wand.
   * - `liftCord`: the blind's lift cord. Pulling it does not raise the slats.
   * - `bottomBar`: the blind's bottom bar.
   */
  export type Affordance =
    | "track"
    | "trackRight"
    | "leftDrawEdge"
    | "rightDrawEdge"
    | "wand"
    | "slatTilt"
    | "tiltWand"
    | "liftCord"
    | "bottomBar";

  /**
   * Measurements of a curtain, in metres: rod `width`, panel `drop`, rod
   * height `mountHeight`, each panel's `panelWidth` and thickness, the rod
   * diameter, the draw `drawTravel` and the wand.
   */
  export type CurtainDimension =
    | "width"
    | "drop"
    | "mountHeight"
    | "panelWidth"
    | "panelThickness"
    | "rodDiameter"
    | "drawTravel"
    | "wandLength"
    | "wandDiameter";

  /**
   * Measurements of a venetian blind, in metres except `tiltTravel` in degrees:
   * `width`, overall `drop`, head rail top height `mountHeight`, head rail,
   * slat pitch and section, bottom bar, tilt wand and lift cord.
   */
  export type BlindsDimension =
    | "width"
    | "drop"
    | "mountHeight"
    | "headHeight"
    | "headDepth"
    | "slatPitch"
    | "slatDepth"
    | "slatThickness"
    | "bottomHeight"
    | "tiltTravel"
    | "wandLength"
    | "wandDiameter"
    | "cordLength"
    | "cordDiameter";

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
   * - `curtain`: two fabric panels drawn along a rod.
   * - `blinds`: a venetian blind with tilting slats.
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
