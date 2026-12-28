import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
  IAutoMovieRigMaterial,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareFoamRollerPart } from "../../internal/gym-parts/declareFoamRollerPart";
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

  /** A roller that is one part, each size as {@link IParams} describes it. */
  export interface IPartParams
    extends
      Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** The whole roller, kilograms. */
    readonly massKg?: PartMeasure;

    /** How deep it sinks under a measured load; rigid when absent. */
    readonly pressed?: IAutoMovieRigMaterial.IPressed;

    /** Its matter; `foam` when absent. */
    readonly material?: string;

    /** `#rrggbb`; {@link COLOR} when absent. */
    readonly color?: string;
  }

  /**
   * Declare a roller as one part that lies along `X` on the floor over `base`.
   *
   * It has the sites `top`, `leftGrip` and `rightGrip`.
   *
   * @param params The sizes and the weight; those of {@link REFERENCE} when absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareFoamRollerPart(params);
  }
}
