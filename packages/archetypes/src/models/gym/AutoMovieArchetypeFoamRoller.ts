import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
} from "@automovie/interface";

import { dressModel } from "../../internal/detail-forms/dressModel";
import { FOAM_ROLLER_COLOR } from "../../internal/strength-equipment/FOAM_ROLLER_COLOR";
import { FOAM_ROLLER_UNITS } from "../../internal/strength-equipment/FOAM_ROLLER_UNITS";
import { STRENGTH_DRESSES } from "../../internal/strength-equipment/STRENGTH_DRESSES";
import { createFoamRoller } from "../../internal/strength-equipment/createFoamRoller";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** A foam roller that a body rolls over on the floor. */
export namespace AutoMovieArchetypeFoamRoller {
  /**
   * Declares one roller lying on the floor along `X`, its middle over the origin.
   *
   * Nothing holds it, so it rolls along `Z` as a round body does. A `bore` makes
   * it a tube.
   *
   * Use `detail: "high"` for the channels moulded round the foam and, in a hollow one,
   * the core that stands in from its ends.
   *
   * @param params The roller's own measures.
   * @param seed Optional seed recorded with these inputs.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeFoamRoller.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFoamRoller.Affordance,
    AutoMovieArchetypeFoamRoller.Dimension
  > {
    const { detail, ...roller } = params;
    return dressModel(
      createFoamRoller(roller, seed),
      detail,
      STRENGTH_DRESSES.foamRoller,
    );
  }

  /**
   * The affordance ids:
   *
   * - `top`: the line a back, a thigh or a calf lies across.
   * - `leftGrip`, `rightGrip`: the halves toward `+X` and `-X`, for two hands.
   */
  export type Affordance = "top" | "leftGrip" | "rightGrip";

  /** Every dimension, described at the parameters. */
  export type Dimension = "length" | "diameter" | "bore" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = FOAM_ROLLER_UNITS;

  /** Every size is the author's, so no dimension has a band. */
  export const BANDS = {} as const;

  /** The authored color of a foam roller. */
  export const COLOR: string = FOAM_ROLLER_COLOR;

  /** One roller. Lengths are in metres. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    readonly location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `foamRoller` when absent. */
    id?: string;

    /** From end to end. */
    length: number;

    /** Outer diameter. */
    diameter: number;

    /** Diameter of the hole through it; absent for a solid roller. */
    bore?: number;

    /** The whole roller, kilograms. */
    mass: number;

    /** How deep the foam sinks under a measured load; rigid when absent. */
    squeeze?: IAutoMovieModelYieldSqueeze;

    /** Flat sRGB swatch; black when absent. */
    color?: string;
  }

  /** Reference solid roller measurements in metres and kilograms. */
  export const REFERENCE = {
    length: 0.4572,
    diameter: 0.1524,
    mass: 0.374,
  } as const;
}
