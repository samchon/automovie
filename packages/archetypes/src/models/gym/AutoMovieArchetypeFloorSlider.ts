import type {
  AutoMovieModelMaterial,
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelFriction,
} from "@automovie/interface";

import { FLOOR_SLIDER_UNITS } from "../../internal/strength-equipment/FLOOR_SLIDER_UNITS";
import { createFloorSlider } from "../../internal/strength-equipment/createFloorSlider";

/** One disc that a foot or a hand slides over the floor on. */
export namespace AutoMovieArchetypeFloorSlider {
  /**
   * Declares one slider lying on the floor over the origin.
   *
   * It has no joint: it slides under the foot or hand that presses on it, as far
   * as the friction of its two faces lets it. A pair is two of them.
   *
   * @param params The slider's own measures.
   * @param seed Optional seed recorded with these inputs.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeFloorSlider.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFloorSlider.Affordance,
    AutoMovieArchetypeFloorSlider.Dimension
  > {
    return createFloorSlider(params, seed);
  }

  /** `tread`: the padded face a foot, a knee or a hand presses on. */
  export type Affordance = "tread";

  /** Every dimension, described at the parameters. */
  export type Dimension = "diameter" | "thickness" | "base" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = FLOOR_SLIDER_UNITS;

  /** Every size is the author's, so no dimension has a band. */
  export const BANDS = {} as const;

  /** One slider. Lengths are in metres. */
  export interface IParams {
    readonly location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `floorSlider` when absent. */
    id?: string;

    /** Across the disc. */
    diameter: number;

    /** Through the whole slider, its pad included. */
    thickness: number;

    /** Through the hard plate under the pad. */
    base: number;

    /** One slider, kilograms. */
    mass: number;

    /** What slides on the floor: plastic on carpet, felt or fabric on wood. */
    underside: AutoMovieModelMaterial;

    /** What the foot or the hand presses on. */
    topside: AutoMovieModelMaterial;

    /** Measured friction of the underside on the floors it is used on. */
    friction?: readonly IAutoMovieModelFriction[];

    /** Flat sRGB swatch of the plate; red when absent. */
    color?: string;
  }
}
