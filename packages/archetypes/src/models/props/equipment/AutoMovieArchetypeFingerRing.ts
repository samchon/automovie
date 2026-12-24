import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { FINGER_RING_BANDS } from "../../../internal/wearable-geometry/FINGER_RING_BANDS";
import { FINGER_RING_UNITS } from "../../../internal/wearable-geometry/FINGER_RING_UNITS";
import { createFingerRingArchetype } from "../../../internal/wearable-geometry/createFingerRingArchetype";

/** Constructs a plain finger ring with an axial socket and top pinch. */
export namespace AutoMovieArchetypeFingerRing {
  /**
   * Build a plain ring centred in the model XY plane.
   *
   * The `wear` socket faces along the hole toward `+Z`. The `hold` pinches the
   * band at its upper side with an aperture equal to wire diameter.
   *
   * @param params Source and measured specimen in metres and kilograms.
   * @param seed Stream for open size or catalogue choices.
   * @returns A model declaration with handling and wearing sites.
   */
  export function create(
    params: AutoMovieArchetypeFingerRing.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFingerRing.Affordance,
    AutoMovieArchetypeFingerRing.Dimension
  > {
    return createFingerRingArchetype(params, seed);
  }

  /**
   * Axial finger `wear` socket at the hole centre, the top `hold` and the side
   * pinches `bandLeft` and `bandRight` toward `+X` and `-X`, and the `spin`
   * joint that turns the band round the finger under them, a turn either way.
   */
  export type Affordance =
    | "wear"
    | "hold"
    | "bandLeft"
    | "bandRight"
    | "spin";

  /**
   * Nominal inner circumference and wire diameter in metres, and mass in
   * kilograms.
   */
  export type Dimension = "circumference" | "wire" | "mass";

  /** Units for the circumference, wire diameter and whole ring mass. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = FINGER_RING_UNITS;

  /**
   * Optional scene ID and finite nominal inner circumference, wire diameter and
   * measured mass.
   */
  export interface IParams {
    location?: IAutoMovieCompilerLocation;
    circumference?: number;
    wire: number;
    mass: number;
    /** Scene object ID, defaulting to `fingerRing`. */
    id?: string;
  }

  /** Nominal inside circumference in metres. */
  export const BANDS: Readonly<Record<"circumference", IAutoMovieModelBand>> =
    FINGER_RING_BANDS;
}
