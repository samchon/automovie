import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { SELFIE_UNITS } from "../../../internal/selfie-stick/SELFIE_UNITS";
import { createSelfieStickArchetype } from "../../../internal/selfie-stick/createSelfieStickArchetype";

/** Declares a telescoping handheld phone mount. */
export namespace AutoMovieArchetypeSelfieStick {
  /**
   * Declare a selfie stick along `+Y` from the end of its grip, its shutter
   * button and phone clamp facing `+Z`.
   *
   * @param params Source location, optional scene ID and every dimension.
   * @param seed Compiler seed; no dimension is sampled.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    return createSelfieStickArchetype(params, seed);
  }

  /**
   * - `grip`: the handle.
   * - `shutterButton`: the thumb button.
   * - `shutterButtonPad`: the button's face, facing `+Z` and moving with it.
   * - `phoneMount`: the face the phone stands on in the clamp.
   * - `wristStrap`: where the loop below the handle bears on the wrist.
   * - `extension`: the whole draw of the stick; the inner tubes, `tube1` and on,
   *   follow it.
   * - `clampPitch`: the clamp's nod, positive forward.
   * - `clampOpening`: the upper jaw's draw against its spring.
   */
  export type Affordance =
    | "grip"
    | "shutterButton"
    | "shutterButtonPad"
    | "phoneMount"
    | "wristStrap"
    | "extension"
    | "clampPitch"
    | "clampOpening"
    | `tube${number}`;

  /**
   * Sizes in metres, the pitch in degrees and the mass in kilograms.
   * `shaftDiameter` is that of the widest tube, `sectionLength` the length of
   * every tube, `neckLength` how far the last one stands out of the others when
   * closed, and `extension` the draw of all together.
   */
  export type Dimension =
    | "gripLength"
    | "gripDiameter"
    | "shaftDiameter"
    | "sectionLength"
    | "neckLength"
    | "overlap"
    | "extension"
    | "clampWidth"
    | "clampDepth"
    | "clampHeight"
    | "clampTravel"
    | "jawThickness"
    | "pitchTravel"
    | "buttonDiameter"
    | "buttonTravel"
    | "strapRadius"
    | "mass";

  /** Source location, optional scene ID and every dimension. */
  export interface IParams extends Record<Dimension, number> {
    location: IAutoMovieCompilerLocation;
    id?: string;
  }

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SELFIE_UNITS;

  /** No dimension is sampled; every one is authored. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand>>
  > = {};

  /** One authored stick, about 0.2 m closed and 1 m drawn; not measured. */
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    gripLength: 0.11,
    gripDiameter: 0.032,
    shaftDiameter: 0.022,
    sectionLength: 0.16,
    neckLength: 0.012,
    overlap: 0.02,
    extension: 0.8,
    clampWidth: 0.03,
    clampDepth: 0.025,
    clampHeight: 0.07,
    clampTravel: 0.025,
    jawThickness: 0.006,
    pitchTravel: 90,
    buttonDiameter: 0.012,
    buttonTravel: 0.001,
    strapRadius: 0.035,
    mass: 0.2,
  };
}
