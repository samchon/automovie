import { FINGER_RING_REFERENCE } from "../../internal/templates/finger-ring/wearable-geometry/FINGER_RING_REFERENCE";
import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { FINGER_RING_BANDS } from "../../internal/templates/finger-ring/wearable-geometry/FINGER_RING_BANDS";
import { FINGER_RING_COLORS } from "../../internal/templates/finger-ring/wearable-geometry/FINGER_RING_COLORS";
import { FINGER_RING_UNITS } from "../../internal/templates/finger-ring/wearable-geometry/FINGER_RING_UNITS";

import { declareFingerRingPart } from "../../internal/templates/finger-ring/wearable-geometry/declareFingerRingPart";

export namespace AutoMovieArchetypeFingerRing {
/**
   * Axial finger `wear` socket at the hole centre, the top `grip` and the side
   * pinches `leftGrip` and `rightGrip` toward `+X` and `-X`, and the `spin`
   * joint that turns the band round the finger under them, without limit.
   */
  export type Affordance =
    | "wear"
    | "grip"
    | "leftGrip"
    | "rightGrip"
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

  /** The part that has a color of its own: the band. */
  export type Colored = "band";

  /** The authored colors of a finger ring whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = FINGER_RING_COLORS;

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

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Nominal inside circumference in metres. */
  export const BANDS: Readonly<Record<"circumference", IAutoMovieModelBand>> =
    FINGER_RING_BANDS;

  /**
   * Reference wire diameter and mass in metres and kilograms, for display and
   * for callers without a measured ring.
   */
  export const REFERENCE: Readonly<Pick<IParams, "wire" | "mass">> = FINGER_RING_REFERENCE;

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a finger ring is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Mass of the ring, kilograms. */
    readonly kg?: number;
  }

  /** Declare a plain finger ring centred in the XY plane with endless `spin` hinge. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareFingerRingPart(params);
  }
}
