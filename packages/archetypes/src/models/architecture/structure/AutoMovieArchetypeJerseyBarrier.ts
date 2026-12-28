import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareJerseyBarrierPart } from "../../../internal/architecture-parts/declareJerseyBarrierPart";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import type { ObstacleDimension } from "../../../internal/mounted-fixtures/ObstacleDimension";
import { fixtureDrawObstacle } from "../../../internal/mounted-fixtures/fixtureDrawObstacle";
import { OBSTACLE_BANDS } from "../../../internal/outdoor-structures/OBSTACLE_BANDS";
import { JERSEY_BARRIER_LOWER_FACE } from "../../../internal/street-fixtures/JERSEY_BARRIER_LOWER_FACE";
import { createJerseyBarrierArchetype } from "../../../internal/street-fixtures/createJerseyBarrierArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a concrete road barrier with sloped sides. */
export namespace AutoMovieArchetypeJerseyBarrier {
  /**
   * A concrete road barrier with its base, upper face and front edge retained
   * for crossing checks.
   *
   * The documented section fixes the high top and projected footprint. The
   * barrier keeps the curb and both convex sloped sections.
   * The object stands on Y = 0 and is approached from +Z.
   *
   * @param params The scene identifier and any dimensions the author states in
   *   place of the published ones.
   * @param seed Resolves unspecified values.
   * @returns The model declaration with its physical inputs.

   */
  export function create(
    params: AutoMovieArchetypeJerseyBarrier.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeJerseyBarrier.Affordance,
    ObstacleDimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createJerseyBarrierArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.kerb,
    );
  }

  /**
   * The affordance ids:
   *
   * - `top`: the narrow top face at `height`, centred over the base, an unrotated
   *   surface frame with `+Y` up where a foot steps or a hand rests; it is the
   *   barrier's `length` along `X` and the top's width (`top`) along `Z`.
   * - `edge`: the top's front edge on `+Z`, the side the barrier is approached
   *   from, a ledge the barrier's `length` long with `+Y` up and `+X` along
   *   it.
   */
  export type Affordance = "edge" | "top";

  /** The dimensions the author may state, inside the published range or not. */
  export type Dimension =
    | "curb"
    | "height"
    | "length"
    | "lowerAngle"
    | "lowerFace"
    | "massPerMetre"
    | "top"
    | "width";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    fixtureDrawObstacle;

  /** The published figures and ranges of a concrete Jersey barrier. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
  > = OBSTACLE_BANDS.jerseyBarrier;

  /** The parts whose color an author may choose: the concrete. */
  export type Colored = "block";

  /** The numeric overrides and optional scene identifier. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    readonly location?: IAutoMovieCompilerLocation;
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;

    /** Colors in place of the authored ones, by part. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The published slope of the lower face above the ground, degrees, per FHWA-RD-89-036 Figure 1. */
  export const LOWER_FACE: number = JERSEY_BARRIER_LOWER_FACE;

  /** Parameters for declaring a concrete Jersey barrier as a reusable part. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Colors in place of the authored ones, by part. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a concrete Jersey barrier as a reusable part exposing `top` and `edge` sites.
   * Supports `detail: "low"` and `detail: "high"` (chamfered concrete curb) on its use.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareJerseyBarrierPart(params);
  }
}
