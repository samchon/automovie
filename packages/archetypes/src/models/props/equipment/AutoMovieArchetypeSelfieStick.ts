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
   * - `phoneMount`: the face the phone stands on in the clamp.
   * - `wristStrap`: the loop below the handle.
   * - `extension`, `clampPitch`: the shaft slider and the clamp hinge.
   */
  export type Affordance =
    | "grip"
    | "shutterButton"
    | "phoneMount"
    | "wristStrap"
    | "extension"
    | "clampPitch";

  /** Sizes in metres and the mass in kilograms. */
  export type Dimension =
    | "gripLength"
    | "gripDiameter"
    | "shaftDiameter"
    | "shaftLength"
    | "extension"
    | "clampWidth"
    | "clampHeight"
    | "jawThickness"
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

  /** One authored stick in metres and kilograms; not measured. */
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    gripLength: 0.11,
    gripDiameter: 0.032,
    shaftDiameter: 0.014,
    shaftLength: 0.25,
    extension: 0.3,
    clampWidth: 0.02,
    clampHeight: 0.075,
    jawThickness: 0.008,
    buttonDiameter: 0.012,
    buttonTravel: 0.001,
    strapRadius: 0.03,
    mass: 0.15,
  };
}
