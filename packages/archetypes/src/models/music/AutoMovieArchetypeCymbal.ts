import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { dressModel } from "../../internal/detail-forms/dressModel";
import { CYMBAL_COLORS } from "../../internal/percussion-geometry/CYMBAL_COLORS";
import { CYMBAL_DRESS } from "../../internal/percussion-geometry/CYMBAL_DRESS";
import { createCymbal } from "../../internal/percussion-geometry/createCymbal";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Constructs a suspended cymbal on its stand. */
export namespace AutoMovieArchetypeCymbal {
  /**
   * The affordance ids:
   *
   * - `edge`: the rim at local -Z, facing up.
   * - `bell`: the raised centre, facing up.
   * - `tilt`: the hinge about which the plate rocks on its felt; its travel
   *   lowers `edge`.
   */
  export type Affordance = "edge" | "bell" | "tilt";

  /** What is coloured: the plate with its bell, the felt and the stand. */
  export type Colored = "plate" | "felt" | "stand";

  /** The colour of each, where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = CYMBAL_COLORS;

  /** Construction sizes in metres and mass in kilograms. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** Unique scene id; defaults to `cymbal`. */
    id?: string;

    /** The plate's top above the floor. */
    height: number;

    /** The plate's thickness. */
    thickness: number;

    /** Where the legs meet the mast, above the floor. */
    joint: number;

    /** Radius of each leg. */
    leg: number;

    /** Radius of the raised bell. */
    bellRadius: number;

    /** Height of the bell above the plate. */
    bellRise: number;

    /** Radius of the mast. */
    mastRadius: number;

    /** From the mast's axis to each foot. */
    reach: number;

    /** Mass of the cymbal with its stand, kilograms. */
    mass: number;

    /** The plate's diameter; a 16-inch crash's when absent. */
    diameter?: number;

    /** Thickness of the felt between mast and plate; an estimated 8 mm when absent. */
    felt?: number;

    /** Radius of the felt; twice the mast's when absent. */
    feltRadius?: number;

    /** How far the plate rocks either way, degrees; an estimated 12 when absent. */
    tilt?: number;

    /** Colours that differ from {@link COLORS}. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * A cymbal that rocks on the felt of a straight tripod stand, whose foot is
   * the origin.
   *
   * @param params Source location, optional scene id and construction sizes.
   * @returns The cymbal's model declaration.
   */
  export function create(
    params: IParams,
  ): IAutoMovieModelDeclaration<Affordance, never> {
    const { detail, ...cymbal } = params;
    return dressModel(createCymbal(cymbal), detail, CYMBAL_DRESS);
  }

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    height: 0.85,
    thickness: 0.002,
    joint: 0.18,
    leg: 0.009,
    bellRadius: 0.055,
    bellRise: 0.022,
    mastRadius: 0.011,
    reach: 0.25,
    mass: 3,
  } as const;
}
