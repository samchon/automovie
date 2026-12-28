import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { IDeclareSeesawPartParams } from "../../../internal/architecture-parts/IDeclareSeesawPartParams";
import { declareSeesawPart } from "../../../internal/architecture-parts/declareSeesawPart";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { SEESAW_UNITS } from "../../../internal/mounted-fixtures/SEESAW_UNITS";
import { declareSeesaw } from "../../../internal/mounted-fixtures/declareSeesaw";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import type { AutoMovieArchetypeDetail as Detail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a playground seesaw with a seat at each end. */
export namespace AutoMovieArchetypeSeesaw {
  /**
   * A playground seesaw: a pivot post with a beam along `z` balanced on it, a
   * seat at each end and a handle inboard of each seat.
   *
   * The pivot axis runs along `x` at `y = pivot`, `z = 0`, above the ground at
   * `y = 0`. The joint `beam` rocks the beam with its seats and handles about it.
   *
   * @param params Every dimension of the post and the beam.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeSeesaw.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSeesaw.Affordance,
    AutoMovieArchetypeSeesaw.Dimension
  > {
    const { detail, ...physical } = params;
    return dressModel(declareSeesaw(physical), detail, FITTING_DETAILS.seesaw);
  }

  /**
   * The affordance ids. At rest the beam lies level, and each rider sits facing the
   * pivot. The ground under the beam is the place's:
   *
   * - `beam`: the hinge the beam rocks on, a positive travel lowering its `+Z` end
   *   and a negative one its `-Z` end, each as far as the ground.
   * - `frontSeat`, `rearSeat`: the seats at the `+Z` and `-Z` ends, on top of the
   *   beam and as wide and deep as the author states. Each frame sits at the
   *   seat's inboard front edge, with `+Y` up and `+Z`
   *   pointing back toward the end.
   * - `frontLeftGrip`, `frontRightGrip`, `rearLeftGrip`, `rearRightGrip`:
   *   the two grip segments of each bar, named for the rider's left and right.
   *
   * Seats and handles ride `beam`.
   */
  export type Affordance =
    | "beam"
    | "frontSeat"
    | "rearSeat"
    | "frontLeftGrip"
    | "frontRightGrip"
    | "rearLeftGrip"
    | "rearRightGrip";

  /**
   * The height of the `pivot`, the square post's `postWidth`, the beam's `length`,
   * `beamWidth` and `beamDepth`, each seat's `seatWidth`, `seatDepth` and
   * `seatThickness`, how far a handle bar stands over the seat's top (`handleRise`)
   * and inboard of the seat (`handleInset`), its `handleDiameter`, how far a hand's
   * middle lies beside the post (`gripOffset`) and the `gripLength` it holds,
   * metres, the whole `mass` and in it the `beamMass` of the beam with its seats
   * and handles, kilograms.
   */
  export type Dimension =
    | "pivot"
    | "length"
    | "postWidth"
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
    | "mass"
    | "beamMass";

  /** Every size of the seesaw, metres, and its masses, kilograms. */
  export interface IParams
    extends Readonly<Record<Dimension, number>>, Detail.IOptions {
    location?: IAutoMovieCompilerLocation;

    /** The scene's model identifier, `seesaw` when omitted. */
    id?: string;

    /** Colors in place of the authored ones, by part. */
    colors?: Readonly<Partial<Record<"post" | "beam" | "seat" | "handle", string>>>;
  }

  /** Units recorded in the model's draw provenance. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = SEESAW_UNITS;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    pivot: 0.55,
    length: 3,
    mass: 68,
    beamMass: 32,
    beamWidth: 0.12,
    beamDepth: 0.08,
    postWidth: 0.2,
    seatWidth: 0.3,
    seatDepth: 0.3,
    seatThickness: 0.04,
    handleRise: 0.45,
    handleInset: 0.15,
    handleDiameter: 0.03,
    gripOffset: 0.12,
    gripLength: 0.1,
  } as const;

  /** Parameters for declaring a playground seesaw as a reusable part. */
  export type IPartParams = IDeclareSeesawPartParams;

  /**
   * Declare a playground seesaw as a composable part with rocking `beam` hinge,
   * `frontSeat`/`rearSeat` and four handle grips. Pass `detail: "high"` on
   * `AutoMovieArchetypePart.use(...)` for chamfered timber beam, post and gripped bars.
   */
  export function part(
    params: IPartParams = {},
  ): IAutoMoviePartAssembly {
    return declareSeesawPart(params);
  }
}
