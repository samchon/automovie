import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelBand,
} from "@automovie/interface";

import { AIRCRAFT_BANDS } from "../../../internal/aircraft-geometry/AIRCRAFT_BANDS";
import { AIRCRAFT_UNITS } from "../../../internal/aircraft-geometry/AIRCRAFT_UNITS";
import { createAircraft } from "../../../internal/aircraft-geometry/createAircraft";

/** Constructs a high-wing light aircraft that the fixed-wing laws fly. */
export namespace AutoMovieArchetypeAircraft {
  /**
   * A Cessna 172S-class high-wing single-engine aircraft standing on its
   * tricycle gear, `+Y` up and its nose toward `+Z`, as
   * `AutoMovieMotionAircraft` reads a rig. The origin is on the ground midway
   * between the main wheels, under their axle, so a takeoff's rotation pivots
   * the body on its main wheels.
   *
   * The length, span and height are the type's; the propeller's diameter and
   * ground clearance, the wheelbase and the wing's area are its POH's. The
   * cowling, cabin and tailcone are three convex cells; the wing is one box
   * across the cabin's roof with a strut under each half; the tailplane and
   * fin stand on the tailcone. The two-bladed propeller and its spinner turn
   * on the `propeller` crank; every other part rides the model's root.
   *
   * @param params The source, airframe measurements and optional fixed dimensions.
   * @param seed The compiler needs a seed for any unfixed range.
   * @returns The model declaration with its joints and contact frames.
   */
  export function create(
    params: AutoMovieArchetypeAircraft.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeAircraft.Affordance,
    AutoMovieArchetypeAircraft.Dimension
  > {
    return createAircraft(params, seed);
  }

  /**
   * The propeller's crank at its hub, its `+Y` along the body's `+Z`, turning
   * continuously; its parts are the spinner and both blades.
   */
  export type Affordance = "propeller";

  /**
   * Spinner to tail, wingtip to wingtip and ground to the fin's top, metres,
   * wing area in square metres and mass in kilograms.
   */
  export type DrawnDimension = "length" | "span" | "height" | "mass" | "wingArea";

  /**
   * Measurements in metres except for ratios. Spinner, firewall, wing lead,
   * tailplane span and chord and fin chords use overall length. Floor, roof
   * and tail heights use overall height. Fuselage width and track use span.
   * Tail and cowl half-widths use cabin half-width. Wing and tailplane
   * thicknesses use their chords. Strut root, chord and reach use cabin
   * height, wing chord from the leading edge and half-span respectively.
   */
  export type FormDimension =
    | "spinnerAheadRatio"
    | "firewallAheadRatio"
    | "wingLeadAheadRatio"
    | "fuselageBottomRatio"
    | "roofRatio"
    | "tailBottomRatio"
    | "tailTopRatio"
    | "fuselageWidthRatio"
    | "tailHalfWidthRatio"
    | "cowlHalfWidthRatio"
    | "cowlHalfHeight"
    | "wingThicknessRatio"
    | "strutChordRatio"
    | "strutRootRatio"
    | "strutReachRatio"
    | "strutRadius"
    | "tailplaneSpanRatio"
    | "tailplaneChordRatio"
    | "tailplaneThicknessRatio"
    | "finRootRatio"
    | "finTipRatio"
    | "finThickness"
    | "trackRatio"
    | "mainTyreRadius"
    | "noseTyreRadius"
    | "tyreWidth"
    | "gearLegRadius"
    | "spinnerRadius"
    | "bladeChord"
    | "bladeThickness";

  /** The complete set of airframe and operating dimensions. */
  export type Dimension = DrawnDimension | FormDimension | "chord";

  /** The model id and any fixed dimensions. */
  export interface IParams extends Partial<Record<DrawnDimension, number>>, Record<FormDimension, number> {
    /** Where the production declares this model. */
    location: IAutoMovieCompilerLocation;

    /** The scene model id, which defaults to aircraft. */
    id?: string;
  }

  /** Units of the dimensions. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    AIRCRAFT_UNITS;

  /** The Cessna 172S's dimensions and mass band, with their sources. */
  export const BANDS: Readonly<Record<DrawnDimension, IAutoMovieModelBand>> =
    AIRCRAFT_BANDS;
}
