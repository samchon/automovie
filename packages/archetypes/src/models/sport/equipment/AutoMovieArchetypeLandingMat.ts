import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { LANDING_MAT_COLOR } from "../../../internal/sport-implements/LANDING_MAT_COLOR";
import { LANDING_MAT_PADS } from "../../../internal/sport-implements/LANDING_MAT_PADS";
import { LANDING_MAT_REFERENCE } from "../../../internal/sport-implements/LANDING_MAT_REFERENCE";
import { LANDING_MAT_UNITS } from "../../../internal/sport-implements/LANDING_MAT_UNITS";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { createLandingMatArchetype } from "../../../internal/sport-implements/createLandingMatArchetype";
import { declareLandingMatPart } from "../../../internal/sport-parts/declareLandingMatPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** The thick foam mat a high jumper or a pole vaulter lands on. */
export namespace AutoMovieArchetypeLandingMat {
  /**
   * A landing mat: the foam bed a high jumper or a pole vaulter comes down on.
   *
   * The mat lies on the floor with the middle of its footprint at the origin,
   * its length along `Z` (the direction of the jump) and its width along `X`.
   * `top` is the top of the bed, the place a landing lies on. The front pads
   * of a pole vault mat lie before the bed at `-Z`, on both sides of the vaulting
   * box.
   *
   * Use `detail: "high"` for the welded cover round the foam.
   *
   * @param params The kind, the front pads, the foam and any dimension the author
   *   states.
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
    const { detail, ...mat } = params;
    return dressModel(
      createLandingMatArchetype(mat, seed),
      detail,
      SPORT_DRESSES.landingMat,
    );
  }

  /**
   * The kinds of mat:
   *
   * - `highJump`: a high jump landing mat.
   * - `poleVault`: a pole vault landing mat.
   */
  export type Kind = "highJump" | "poleVault";

  /** The affordance ids: `top`, the top of the bed. */
  export type Affordance = "top";

  /**
   * The dimensions, metres unless stated:
   *
   * - `length`: the bed along `Z`, the jump's direction.
   * - `width`: along `X`.
   * - `height`: the top above the floor.
   * - `padLength`: the front pads along `Z`, before the bed.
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

  /** What the front pads measure where the author states nothing. */
  export const PADS: Readonly<Partial<Record<Dimension, number>>> =
    LANDING_MAT_PADS;

  /**
   * What the bed measures where the author states nothing, by kind: the least the
   * rules allow in a competition. A practice mat may state less.
   */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = {
    highJump: { ...LANDING_MAT_REFERENCE.highJump, mass: 450 },
    poleVault: { ...LANDING_MAT_REFERENCE.poleVault, mass: 450 },
  };

  /** The authored color of a landing mat. */
  export const COLOR: string = LANDING_MAT_COLOR;

  /**
   * The parameters: the kind, the front pads, the foam and the sizes. A mat without a
   * kind is its author's own, whose `length`, `width` and `height` are then required.
   */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    mass: number;
    /** Which mat; its author's own when absent. */
    kind?: Kind;
    /** Whether two pads lie before the bed, round a vaulting box; none when absent. */
    frontPads?: boolean;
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

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      highJump: true,
      poleVault: true,
    }),
  } as const;

  /** A landing mat as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly kind?: Kind;
    readonly frontPads?: boolean;
    /**
     * How the foam sinks, from an indentation test of this mat. Absent, the mat
     * does not give way.
     */
    readonly foam?: Omit<IAutoMovieModelYieldSqueeze, "type">;
    readonly massKg?: PartMeasure;
    readonly color?: string;
  }

  /** Declare a high-jump or pole-vault landing mat as one part exposing `top`. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareLandingMatPart(params);
  }
}
