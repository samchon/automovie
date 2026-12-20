import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import { CAMEL_CONSTRUCTION } from "../../../internal/quadruped-anatomy/CAMEL_CONSTRUCTION";
import type { CamelCohortsName } from "../../../internal/quadruped-anatomy/CamelCohortsName";
import { createCamel } from "../../../internal/quadruped-anatomy/createCamel";
import type { CreateCohortQuadrupedAffordance } from "../../../internal/quadruped-placement/CreateCohortQuadrupedAffordance";
import type { ICreateCohortQuadrupedParams as IcreateCohortQuadrupedParams } from "../../../internal/quadruped-placement/ICreateCohortQuadrupedParams";
import { AutoMovieArchetypeQuadrupedEquipment } from "../domestic/AutoMovieArchetypeQuadrupedEquipment";

/** A single-hump dromedary with an optional pack and lead. */
export namespace AutoMovieArchetypeCamel {
  /**
   * A coarse single-hump dromedary reference with an explicitly authored pack
   * or lead.
   *
   * @param params Positive authored whole-model kilograms, optional fixed
   *   reference and equipment.
   * @param seed Resolves omitted choices and tempo.
   * @returns The authored model and its measurement choices.
   */
  export function create(
    params: AutoMovieArchetypeCamel.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<CreateCohortQuadrupedAffordance> {
    return createCamel(params, seed);
  }

  /**
   * Explicit pooled gallery reference and authored complete mass; neither class
   * nor overall source supplied weight.
   */
  export const REFERENCE: Readonly<Required<Pick<IParams, "mass" | "cohort">>> =
    {
      mass: 450,
      cohort: "mauritanian-adult-female",
    };

  /**
   * The source gives no body weight, so complete model kilograms remain
   * required.
   */
  export interface IParams extends IcreateCohortQuadrupedParams {
    readonly location: IAutoMovieCompilerLocation;
    /** Required authored complete kilograms; no reference row supplies mass. */
    mass: number;

    /** Fix one whole source vector; seeded omission draws among five groups. */
    cohort?: CamelCohortsName;

    /** Authored side pack. */
    equipment?: Pick<AutoMovieArchetypeQuadrupedEquipment.IParams, "pack">;
  }

  /**
   * Named normalized hump estimates: radius/withers and distance behind trunk
   * midpoint/trunk length.
   */
  export const CONSTRUCTION: Readonly<IConstruction> = CAMEL_CONSTRUCTION;

  /** The hump's estimated size and place, the shape of `CONSTRUCTION`. */
  export interface IConstruction {
    /** The hump's radius over the height at the withers, a ratio. */
    humpRadius: number;

    /**
     * How far the hump sits behind the trunk's midpoint, over the trunk's
     * length, a ratio.
     */
    humpBehind: number;
  }
}
