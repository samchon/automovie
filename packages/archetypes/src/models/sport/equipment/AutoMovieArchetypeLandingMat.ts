import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { LANDING_MAT_LAYOUTS } from "../../../internal/sport-implements/LANDING_MAT_LAYOUTS";
import { LANDING_MAT_REFERENCE } from "../../../internal/sport-implements/LANDING_MAT_REFERENCE";
import { LANDING_MAT_UNITS } from "../../../internal/sport-implements/LANDING_MAT_UNITS";
import { createLandingMatArchetype } from "../../../internal/sport-implements/createLandingMatArchetype";

/** Constructs the landing mat archetype from its recipe. */
export namespace AutoMovieArchetypeLandingMat {
  /**
   * A landing mat: the foam bed a high jumper or a pole vaulter comes down on.
   *
   * The mat lies on the floor with the middle of its footprint at the origin,
   * its length along `Z` (the direction of the jump) and its width along `X`.
   * `surface` is the top of the bed, the place a landing lies on. A pole vault
   * mat's front pads lie before the bed at `-Z`, on both sides of the vaulting
   * box.
   *
   * @param params The kind, a pole vault mat's layout, the foam and any dimension
   *   the author states.
   * @param seed No dimension is drawn; kept for a caller that seeds every model.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeLandingMat.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLandingMat.Affordance,
    AutoMovieArchetypeLandingMat.Dimension
  > {
    return createLandingMatArchetype(params, seed);
  }

  /**
   * The kinds of mat:
   *
   * - `highJump`: a high jump landing mat.
   * - `poleVault`: a pole vault landing mat.
   */
  export type Kind = "highJump" | "poleVault";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    highJump: true,
    poleVault: true,
  });

  /** The affordance ids: `surface`, the top of the bed. */
  export type Affordance = "surface";

  /**
   * The dimensions, metres unless stated:
   *
   * - `length`: along `Z`, the jump's direction, front pads included.
   * - `width`: along `X`.
   * - `height`: the top above the floor.
   * - `padLength`: the front pads along `Z`.
   * - `boxGap`: between the front pads, where the vaulting box lies.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "length"
    | "width"
    | "height"
    | "padLength"
    | "boxGap"
    | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    LANDING_MAT_UNITS;

  /** A pole vault mat's layouts. */
  export type Layout = "without front pads" | "with front pads";

  /**
   * The least length of each layout, by kind: the pole vault's
   * landing area "6 m by 6 m by 0.8 m behind the box, 8 m with the front pads"
   * (https://pausatf.org/wp-content/uploads/2025/01/Pole-Vault-Rules-Comparison-Color-2025.pdf).
   */
  export const LAYOUTS: Readonly<
    Partial<
      Record<
        Kind,
        Readonly<Record<Layout, Readonly<Partial<Record<Dimension, number>>>>>
      >
    >
  > = LANDING_MAT_LAYOUTS;

  /**
   * What a dimension is where the author states none, by kind: the least the
   * rules allow in a competition. A practice mat may state less.
   */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = LANDING_MAT_REFERENCE;

  /** The parameters: the kind, a pole vault mat's layout, the foam and the sizes. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    mass: number;
    /** Which mat. */
    kind: Kind;
    /**
     * A pole vault mat's layout; `without front pads` when absent. A high jump mat
     * has none.
     */
    layout?: Layout;
    /**
     * How the foam sinks, from an indentation test of this mat. Absent, the mat
     * does not give way, and the motion plays the sinking.
     */
    foam?: Omit<IAutoMovieModelYieldSqueeze, "type">;
    /** Its colour, `#rrggbb`; an authored blue when absent. */
    color?: string;
    /** The model's id, unique in a scene; `landingMat` when absent. */
    id?: string;
  }
}
