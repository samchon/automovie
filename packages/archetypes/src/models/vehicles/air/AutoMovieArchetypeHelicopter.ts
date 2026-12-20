import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelBand,
} from "@automovie/interface";

import { HELICOPTER_BANDS } from "../../../internal/helicopter-geometry/HELICOPTER_BANDS";
import { HELICOPTER_UNITS } from "../../../internal/helicopter-geometry/HELICOPTER_UNITS";
import { createHelicopter } from "../../../internal/helicopter-geometry/createHelicopter";

/** Constructs a light helicopter that the rotorcraft laws fly. */
export namespace AutoMovieArchetypeHelicopter {
  /**
   * A Robinson R44 II-class light helicopter standing on its skids, `+Y` up
   * along its mast and its nose toward `+Z`, as `AutoMovieMotionRotorcraft`
   * reads a rig. The origin is on the ground under the mast.
   *
   * The length, hull width, height and both rotors' diameters are the type's
   * certificate data. The cabin and tailboom are convex cells; the mast rises
   * from the roof to the main rotor's hub at the top of the height. The main
   * rotor's two blades and hub turn about `+Y` on the `mainRotor` crank, the
   * link `AutoMovieMotionRotorcraft.autorotate` takes as its `rotor`; the tail
   * rotor's two blades turn about `+X` on the `tailRotor` crank on the boom's
   * left. Every other part rides the model's root.
   *
   * @param params The source, airframe measurements and optional fixed dimensions.
   * @param seed The compiler needs a seed for any unfixed range.
   * @returns The model declaration with its joints and contact frames.
   */
  export function create(
    params: AutoMovieArchetypeHelicopter.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHelicopter.Affordance,
    AutoMovieArchetypeHelicopter.Dimension
  > {
    return createHelicopter(params, seed);
  }

  /**
   * The rotors' cranks, each turning continuously:
   *
   * - `mainRotor`: at the main rotor's hub, its `+Y` the body's, carrying the
   *   hub and both blades.
   * - `tailRotor`: at the tail rotor's hub, its `+Y` the body's `+X`,
   *   carrying both blades.
   */
  export type Affordance = "mainRotor" | "tailRotor";

  /**
   * Metres: the main rotor's tip ahead to the tail rotor's tip behind, the
   * hull's width, the ground to the hub's top and both rotors' diameters; the
   * mass, kilograms.
   */
  export type DrawnDimension = "length" | "width" | "height" | "rotor" | "tailRotor" | "mass";

  /**
   * Measurements in metres except for ratios. Nose, shoulder setback, cabin
   * back, skid setback and fin half-height use overall length. Floor, roof
   * and boom heights use overall height. Chin and nose top use cabin height
   * above the floor. Nose and boom half-widths use hull half-width, taper
   * uses boom half-width and skid tread uses hull width.
   */
  export type FormDimension =
    | "noseAheadRatio"
    | "shoulderBehindRatio"
    | "cabinBackRatio"
    | "skidAheadRatio"
    | "finRatio"
    | "floorRatio"
    | "roofRatio"
    | "boomRatio"
    | "chinRatio"
    | "noseTopRatio"
    | "noseHalfRatio"
    | "boomHalfRatio"
    | "boomTaperRatio"
    | "treadRatio"
    | "hubRadius"
    | "mastRadius"
    | "skidRadius"
    | "mainChord"
    | "tailChord"
    | "bladeThickness"
    | "tailHubOffset"
    | "finThickness";

  /** The complete set of airframe and operating dimensions. */
  export type Dimension = DrawnDimension | FormDimension;

  /** The model id and any fixed dimensions. */
  export interface IParams extends Partial<Record<DrawnDimension, number>>, Record<FormDimension, number> {
    /** Where the production declares this model. */
    location: IAutoMovieCompilerLocation;

    /** The scene model id, which defaults to helicopter. */
    id?: string;
  }

  /** Units of the dimensions. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HELICOPTER_UNITS;

  /** The R44 II's dimensions and mass band, with their sources. */
  export const BANDS: Readonly<Record<DrawnDimension, IAutoMovieModelBand>> =
    HELICOPTER_BANDS;
}
