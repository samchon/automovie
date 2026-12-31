import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
  IAutoMovieRigMaterial,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/templates/gym/animal-parts/PartMeasure";

import { declareFoamRollerPart } from "../../internal/templates/gym/gym-parts/declareFoamRollerPart";
import { FOAM_ROLLER_COLOR } from "../../internal/templates/gym/strength-equipment/FOAM_ROLLER_COLOR";
import { FOAM_ROLLER_UNITS } from "../../internal/templates/gym/strength-equipment/FOAM_ROLLER_UNITS";

/** A foam roller that a body rolls over on the floor. */
export namespace AutoMovieArchetypeFoamRoller {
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
  export interface IParams {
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
