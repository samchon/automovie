import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { IDeclareSwingPartParams } from "../../../internal/architecture-parts/IDeclareSwingPartParams";
import { declareSwingPart } from "../../../internal/architecture-parts/declareSwingPart";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { SWING_UNITS } from "../../../internal/mounted-fixtures/SWING_UNITS";
import { createSwingArchetype } from "../../../internal/mounted-fixtures/createSwingArchetype";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import type { AutoMovieArchetypeDetail as Detail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a playground swing on two chains. */
export namespace AutoMovieArchetypeSwing {
  /**
   * A playground swing: a crossbeam on two posts and a seat hung on two chains
   * from the beam's pivot axis.
   *
   * The pivot axis runs along `x` at `y = pivot`, `z = 0`, above the ground at
   * `y = 0`; the seat hangs below it, and the joint `swing` swings it with its
   * chains in the `y`-`z` plane.
   *
   * @param params Every dimension of the frame and the seat.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeSwing.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSwing.Affordance,
    AutoMovieArchetypeSwing.Dimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createSwingArchetype(physical),
      detail,
      FITTING_DETAILS.swing,
    );
  }

  /**
   * The affordance ids. The ground under the beam is the place's:
   *
   * - `swing`: the hinge at the pivot. A positive travel swings the seat back toward
   *   `-Z`, a negative one ahead, each until its chains lie level.
   * - `seat`: the sitting surface, an unrotated seat frame at its front edge on
   *   `+Z`, `seatWidth` wide and `seatDepth` deep.
   * - `leftChain`, `rightChain`: where the seated rider holds the chains on `+X`
   *   and `-X`, the swing's `grip` above the seat. Each is a handle a
   *   hand grips in a power grip round the chain, with `+X` up the chain and
   *   `+Y` along `-Z`; any turn about it is the same grasp.
   *
   * The seat and the holds ride `swing`.
   */
  export type Affordance = "swing" | "seat" | "leftChain" | "rightChain";

  /**
   * The height of the beam's axis (`pivot`), the seat's top above the ground
   * (`clearance`), the seat's `seatWidth`, `seatDepth` and `thickness`, its
   * `chainDiameter`, the middle of a hand's hold above the seat (`grip`) and the
   * `gripLength` it takes, the distance from a seat's edge to its post's axis
   * (`sideAllowance`), `postDiameter` and `beamDiameter`, metres, the
   * whole `mass` and in it the `seatMass` of the seat with its chains, kilograms.
   */
  export type Dimension =
    | "pivot"
    | "clearance"
    | "seatWidth"
    | "seatDepth"
    | "thickness"
    | "chainDiameter"
    | "grip"
    | "gripLength"
    | "sideAllowance"
    | "postDiameter"
    | "beamDiameter"
    | "mass"
    | "seatMass";

  /** Every size of the swing, metres, and its masses, kilograms. */
  export interface IParams
    extends Readonly<Record<Dimension, number>>, Detail.IOptions {
    location?: IAutoMovieCompilerLocation;

    /** The scene's model identifier, `swing` when omitted. */
    id?: string;

    /** Colors in place of the authored ones, by part. */
    colors?: Readonly<Partial<Record<"frame" | "seat" | "chain", string>>>;
  }

  /** Units recorded in the model's draw provenance. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = SWING_UNITS;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    pivot: 2.4,
    clearance: 0.4,
    seatWidth: 0.45,
    seatDepth: 0.17,
    grip: 0.6,
    sideAllowance: 0.3,
    postDiameter: 0.08,
    beamDiameter: 0.1,
    seatMass: 4,
    mass: 104,
    thickness: 0.03,
    chainDiameter: 0.02,
    gripLength: 0.2,
  } as const;

  /** Parameters for declaring a playground swing as a reusable part. */
  export type IPartParams = IDeclareSwingPartParams;

  /**
   * Declare a playground swing on two chains as a composable part with `swing`
   * hinge, `seat` and `leftChain`/`rightChain` holds. Pass `detail: "high"` on
   * `AutoMovieArchetypePart.use(...)` for a slatted seat and beaded crossbeam.
   */
  export function part(
    params: IPartParams = {},
  ): IAutoMoviePartAssembly {
    return declareSwingPart(params);
  }
}
