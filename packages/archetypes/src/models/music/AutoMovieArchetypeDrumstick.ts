import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { dressModel } from "../../internal/detail-forms/dressModel";
import { DRUMSTICK_COLOR } from "../../internal/percussion-geometry/DRUMSTICK_COLOR";
import { createDrumstick } from "../../internal/percussion-geometry/createDrumstick";
import { drumstickDress } from "../../internal/percussion-geometry/drumstickDress";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Constructs a wooden drumstick. */
export namespace AutoMovieArchetypeDrumstick {
  /** The authored color of a drumstick, bare hickory's. */
  export const COLOR: string = DRUMSTICK_COLOR;

  /**
   * The affordance ids:
   *
   * - `grip`: the shaft's axis where the hand closes round it.
   * - `face`: the bead's tangent point on +Z, which strikes.
   */
  export type Affordance = "grip" | "face";

  /** Construction sizes in metres, mass in kilograms and ratios without units. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** Unique scene id; defaults to `drumstick`. */
    id?: string;

    /** Overall length; the 5A's 16 inches when absent. */
    length?: number;

    /** The shaft's diameter; the 5A's 0.565 inches when absent. */
    diameter?: number;

    /** The bead's radius. */
    bead: number;

    /** From the butt to the middle of the hand. */
    grip: number;

    /** The straight shaft's share of the overall length. */
    shaftFraction: number;

    /** The shoulder's narrow end at the bead over the shaft's diameter. */
    neckRatio: number;

    /** Kilograms. */
    mass: number;

    /** The stick's colour; bare hickory's when absent. */
    color?: string;
  }

  /**
   * A stick along +Y with its butt at the origin: a straight shaft, a shoulder
   * that tapers and a round bead.
   *
   * @param params Source location, optional scene id and construction sizes.
   * @returns The drumstick's model declaration.
   */
  export function create(
    params: IParams,
  ): IAutoMovieModelDeclaration<Affordance, never> {
    const { detail, ...stick } = params;
    return dressModel(
      createDrumstick(stick),
      detail,
      drumstickDress(stick.neckRatio),
    );
  }

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    bead: 0.009,
    grip: 0.105,
    shaftFraction: 0.8,
    neckRatio: 0.55,
    mass: 0.05,
  } as const;
}
