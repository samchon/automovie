import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLine,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import { SCUBA_SET_COLORS } from "../../../internal/wearable-geometry/SCUBA_SET_COLORS";
import { SCUBA_SET_REFERENCE } from "../../../internal/wearable-geometry/SCUBA_SET_REFERENCE";
import { SCUBA_SET_UNITS } from "../../../internal/wearable-geometry/SCUBA_SET_UNITS";
import { createScubaSetArchetype } from "../../../internal/wearable-geometry/createScubaSetArchetype";
import { declareScubaSetPart } from "../../../internal/wearable-geometry/declareScubaSetPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a scuba cylinder on a jacket, with its valve, hose and second stage. */
export namespace AutoMovieArchetypeScubaSet {
  /**
   * A scuba cylinder on a buoyancy jacket, with a valve, a first stage and a hose
   * over the right shoulder to the second stage. Its origin is the jacket's back
   * plate centre, `+Z` out of the diver's back and `+Y` toward the head. `wear` is
   * the jacket's inside, `+Y` toward the diver's back; `regulator` is the second
   * stage the mouth takes, which hangs on the hose where that states its matter. No
   * strap of the jacket goes round the diver.
   *
   * @param params The cylinder's authored size, the set's mass and any size of its
   *   other parts.
   * @param seed The draw's seed; no dimension is left to draw.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeScubaSet.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeScubaSet.Affordance,
    AutoMovieArchetypeScubaSet.Dimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createScubaSetArchetype(physical, seed),
      detail,
      FITTING_DETAILS.scubaSet,
    );
  }

  /* The scuba set's dimensions and socket. */
  /**
   * The affordance ids. The set's origin is the jacket's back plate centre,
   * `+Z` out of the diver's back and `+Y` toward the head:
   *
   * - `wear`: the jacket's inside, `jacketDepth` before the plate, a socket whose
   *   `+Y` points toward the diver's back along `-Z` and whose `+X` runs toward
   *   the head. It seats on the wearer's back.
   * - `regulator`: the second stage the mouth takes, an unrotated socket
   *   `mouthSide` to `+X`, `mouthRise` above half the cylinder's `length` and
   *   `mouthReach` from the plate along `-Z`, toward the diver.
   * - `hosePort`: the first stage's middle, a socket along `+X` where the hose
   *   begins.
   */
  export type Affordance = "wear" | "regulator" | "hosePort";

  /** The cylinder's length and diameter, and the set's mass. */
  export type CylinderDimension = "length" | "diameter" | "mass";

  /**
   * The rest of the set, metres:
   *
   * - `jacketWidth`, `jacketHeight`, `jacketDepth`: the jacket on the back.
   * - `plateDepth`: from the jacket to the cylinder; `bandWidth` and `bandHeight`
   *   are the holder's across and along the back.
   * - `valveDiameter`, `valveHeight`: the valve on the cylinder's top.
   * - `firstDiameter`: the first stage on the valve.
   * - `hoseDiameter`, `hoseSide`: the hose and how far right of the spine it passes
   *   the shoulder.
   * - `secondDiameter`, `secondDepth`: the second stage before the mouth.
   * - `mouthSide`, `mouthRise`, `mouthReach`: the mouth's place, as `regulator`
   *   states.
   */
  export type ShapeDimension =
    | "jacketWidth"
    | "jacketHeight"
    | "jacketDepth"
    | "plateDepth"
    | "bandWidth"
    | "bandHeight"
    | "valveDiameter"
    | "valveHeight"
    | "firstDiameter"
    | "hoseDiameter"
    | "hoseSide"
    | "secondDiameter"
    | "secondDepth"
    | "mouthSide"
    | "mouthRise"
    | "mouthReach";

  /** Every dimension of a set. */
  export type Dimension = CylinderDimension | ShapeDimension;

  /**
   * One complete layout for display and for callers without a measured scuba
   * set. Its sizes are estimates that an author can state over.
   */
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    ...SCUBA_SET_REFERENCE,
    length: 0.65,
    diameter: 0.18,
    mass: 17.5,
  };

  /**
   * The parts that have a color of their own:
   *
   * - `cylinder`: the cylinder.
   * - `jacket`: the jacket and the plate that holds the cylinder.
   * - `valve`: the valve and the first stage on it.
   * - `regulator`: the second stage and its hose.
   */
  export type Colored = "cylinder" | "jacket" | "valve" | "regulator";

  /** The authored colors of a scuba set whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SCUBA_SET_COLORS;

  /** Source location, optional scene identity and positive dimensions. */
  export interface IParams
    extends
      Record<CylinderDimension, number>,
      Partial<Record<ShapeDimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** Scene subject id. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** What was measured of the hose's whole cross section; stiff when absent. */
    hose?: IAutoMovieModelLine.IMatter;

    /** Measured cloth of the buoyancy jacket. Without it the pieces stay rigid. */
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  }

  /** Units of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SCUBA_SET_UNITS;

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a scuba set is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Measured hose stiffness; stiff when absent. */
    readonly hose?: IAutoMovieModelLine.IMatter;

    /** Mass of the scuba set, kilograms. */
    readonly kg?: number;

    /** Measured cloth of the buoyancy jacket. Without it the pieces stay rigid. */
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  }

  /** Declare a scuba cylinder, buoyancy jacket and regulator with `wear`, `regulator` and `hosePort`. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareScubaSetPart(params, REFERENCE);
  }
}
