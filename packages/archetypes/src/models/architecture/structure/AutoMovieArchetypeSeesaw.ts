import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { SEESAW_UNITS } from "../../../internal/mounted-fixtures/SEESAW_UNITS";
import { declareSeesaw } from "../../../internal/mounted-fixtures/declareSeesaw";
import { declareSeesawBeam } from "../../../internal/mounted-fixtures/declareSeesawBeam";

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
   * @param params Every dimension of the post and the beam.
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
   * The post's affordance id `bearing`: the top of the post, on which the beam's
   * underside rests. The ground under the beam is the place's.
   */
  export type Affordance = "bearing";

  /**
   * The height of the `pivot`, the beam's `length` and `beamDepth` and the
   * square post's `postWidth`, metres, and the post's own `mass`, kilograms.
   */
  export type Dimension =
    | "pivot"
    | "length"
    | "beamDepth"
    | "postWidth"
    | "mass";

  /**
   * The beam's affordance ids, in the beam's own frame, whose origin is the
   * pivot. Each rider sits facing the pivot:
   *
   * - `frontSeat`, `rearSeat`: the seats at the `+Z` and `-Z` ends, on top of the
   *   beam and as wide and deep as the author states. Each frame sits at the
   *   seat's inboard front edge, with `+Y` up and `+Z`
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

  /**
   * The beam's `length`, `beamWidth` and `beamDepth`, each seat's `seatWidth`,
   * `seatDepth` and `seatThickness`, how far a handle bar stands over the seat's
   * top (`handleRise`) and inboard of the seat (`handleInset`), its
   * `handleDiameter`, how far a hand's middle lies beside the post
   * (`gripOffset`) and the `gripLength` it holds, metres, and the beam's `mass`
   * with its fittings, kilograms.
   */
  export type BeamDimension =
    | "length"
    | "beamWidth"
    | "beamDepth"
    | "seatWidth"
    | "seatDepth"
    | "seatThickness"
    | "handleRise"
    | "handleInset"
    | "handleDiameter"
    | "gripOffset"
    | "gripLength"
    | "mass";

  /** Every size of the post and the beam, metres, and the post's mass. */
  export interface IParams
    extends Readonly<
      Record<Dimension | Exclude<BeamDimension, "mass">, number>
    > {
    location?: IAutoMovieCompilerLocation;

    /** The scene's model identifier, `seesaw` when omitted. */
    id?: string;

    /** The rocking beam's mass with its seats and handles, kilograms. */
    beamMass: number;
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
