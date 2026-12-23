import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { STYLUS_BANDS } from "../../../internal/digital-stylus/STYLUS_BANDS";
import { STYLUS_REFERENCE } from "../../../internal/digital-stylus/STYLUS_REFERENCE";
import { STYLUS_UNITS } from "../../../internal/digital-stylus/STYLUS_UNITS";
import { createStylusArchetype } from "../../../internal/digital-stylus/createStylusArchetype";

/** Declares a tablet drawing pen with a side button and an eraser end. */
export namespace AutoMovieArchetypeStylus {
  /**
   * Declare a stylus lying along `+Z`, its eraser at Z zero and its drawing tip
   * at the far end.
   *
   * The round barrel runs from the eraser to a tapered nose. The side button
   * stands on the `+Y` side and sinks by `buttonTravel` when pressed.
   *
   * @param params Source location, optional scene ID, the layout of the nose,
   *   the eraser and the side button, and any measurement to fix.
   * @param seed Compiler seed for the measurements `params` leaves out.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeStylus.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStylus.Affordance,
    AutoMovieArchetypeStylus.Dimension
  > {
    return createStylusArchetype(params, seed);
  }

  /**
   * Places and controls of the stylus.
   *
   * - `grip`: the precision grasp round the barrel between the nose and the side
   *   button.
   * - `tip`: the drawing point, facing `+Z`.
   * - `eraserEnd`: the erasing face at the other end, facing `-Z`.
   * - `sideButton`: the button on the barrel, pressed along `-Y`.
   * - `sideButtonPad`: the button's top, which a finger presses, moving with it.
   */
  export type Affordance =
    | "grip"
    | "tip"
    | "eraserEnd"
    | "sideButton"
    | "sideButtonPad";

  /**
   * Measurements a seed draws from {@link BANDS}: the whole length, the barrel
   * diameter and the button's travel in metres, and the mass in kilograms.
   */
  export type Drawn = "length" | "diameter" | "mass" | "buttonTravel";

  /**
   * Layout the author states, in metres.
   *
   * - `noseLength`: length of the taper that ends in the tip.
   * - `eraserLength`: length of the eraser at the other end.
   * - `buttonLength`: length of the side button along the barrel.
   * - `buttonWidth`: width of the side button across the barrel.
   * - `buttonRise`: height of the released button above the barrel.
   * - `buttonSetback`: distance from the tip back to the button's middle.
   */
  export type Authored =
    | "noseLength"
    | "eraserLength"
    | "buttonLength"
    | "buttonWidth"
    | "buttonRise"
    | "buttonSetback";

  /** Every measurement of the stylus. */
  export type Dimension = Drawn | Authored;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    STYLUS_UNITS;

  /** Source location, optional scene ID, the layout and any fixed measurement. */
  export interface IParams
    extends Record<Authored, number>,
      Partial<Record<Drawn, number>> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `stylus`. */
    id?: string;
  }

  /** Measured ranges of the drawn measurements, each with its unit and source. */
  export const BANDS: Readonly<Record<Drawn, IAutoMovieModelBand>> =
    STYLUS_BANDS;

  /**
   * One authored layout for display and for callers without a measured stylus.
   * No product was measured for it. Pass it, or your own, to {@link create}.
   */
  export const REFERENCE: Readonly<Record<Authored, number>> = STYLUS_REFERENCE;
}
