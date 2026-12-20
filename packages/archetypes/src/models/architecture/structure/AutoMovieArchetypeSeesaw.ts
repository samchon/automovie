import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieModelUnit } from "@automovie/interface";

import { SEESAW_UNITS } from "../../../internal/mounted-fixtures/SEESAW_UNITS";
import { declareSeesawBeam } from "../../../internal/mounted-fixtures/declareSeesawBeam";
import { declareSeesaw } from "../../../internal/mounted-fixtures/declareSeesaw";

/** Constructs the seesaw archetype from its recipe. */
export namespace AutoMovieArchetypeSeesaw {
  /**
   * A playground seesaw: a pivot post with a beam along `z` balanced on it, a
   * seat at each end and a handle inboard of each seat.
   *
   * The pivot axis runs along `x` at `y = pivot`, `z = 0`, above the ground at
   * `y = 0`. This model draws the fixed post. The beam with its seats and
   * handles is a separate rigid model, `AutoMovieArchetypeSeesaw.beam`, whose
   * origin is the pivot, so a rotation of its frame about the pivot axis rocks
   * it.
   *
   * @param params Fixed dimensions.
   * @returns The fixed assembly declaration.
   */
  export function create(
    params: AutoMovieArchetypeSeesaw.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSeesaw.Affordance,
    AutoMovieArchetypeSeesaw.Dimension
  > {
    return declareSeesaw(params);
  }

  /* The seesaw's dimensions and its rocking beam. */
  /**
   * The post's affordance id `ground`: the ground under the beam, an unrotated
   * surface frame at the origin with `+Y` up, 1 m along `X` and the beam's
   * `length` along `Z`, where riders stand, push off and land.
   */
  export type Affordance = "ground";

  /** Pivot height and beam length in metres, and post mass in kilograms. */
  export type Dimension = "pivot" | "length" | "mass";

  /**
   * The beam's affordance ids, in the beam's own frame, whose origin is the
   * pivot. Each rider sits facing the pivot:
   *
   * - `frontSeat`, `rearSeat`: the seats near the `+Z` and `-Z` ends, 8 cm above
   *   the beam's axis, each 0.3 m wide and 0.3 m deep. Each frame sits at the
   *   seat's inboard front edge, 0.3 m from its end, with `+Y` up and `+Z`
   *   pointing back toward the end.
   * - `frontLeftHandle`, `frontRightHandle`, `rearLeftHandle`, `rearRightHandle`:
   *   the two grip segments of each bar, named for the rider's left and right.
   */
  export type BeamAffordance =
    | "frontSeat"
    | "rearSeat"
    | "frontLeftHandle"
    | "frontRightHandle"
    | "rearLeftHandle"
    | "rearRightHandle";

  /** The beam's length in metres and mass in kilograms. */
  export type BeamDimension = "length" | "mass";

  /** Installed and moving parts, in metres and kilograms. */
  export interface IParams extends Readonly<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    /** The scene's model identifier, `seesaw` when omitted. */
    id?: string;
    beamMass: number;
    beamWidth: number;
    beamDepth: number;
    postWidth: number;
    seatWidth: number;
    seatDepth: number;
    seatThickness: number;
    handleRise: number;
    handleInset: number;
    handleDiameter: number;
    gripOffset: number;
    gripLength: number;
    groundWidth: number;
  }

  /** Units recorded in the model's draw provenance. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = SEESAW_UNITS;


  /**
   * The beam with its seats and handles as one rigid model whose origin is the
   * pivot: the front seat at `+z`, the rear seat at `-z`, each rider facing the
   * pivot with a handle inboard of the seat.
   *
   * @param seesaw The seesaw whose beam this is.
   * @returns The beam model.
   */
  export function beam(
    seesaw: IParams,
  ): IAutoMovieModelDeclaration<BeamAffordance, BeamDimension> {
    return declareSeesawBeam(seesaw);
  }
}
