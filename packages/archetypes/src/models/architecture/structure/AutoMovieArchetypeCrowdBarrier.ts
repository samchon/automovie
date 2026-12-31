import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareCrowdBarrierPart } from "../../../internal/architecture-parts/declareCrowdBarrierPart";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import type { ObstacleDimension } from "../../../internal/mounted-fixtures/ObstacleDimension";
import { fixtureDrawObstacle } from "../../../internal/mounted-fixtures/fixtureDrawObstacle";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import { createCrowdBarrierArchetype } from "../../../internal/street-fixtures/createCrowdBarrierArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a steel crowd barrier with feet and pickets. */
export namespace AutoMovieArchetypeCrowdBarrier {
  /**
   * A steel crowd barrier with feet, pickets and an accessible upper rail.
   *
   * The frame's drawn height, tube size and picket spacing place a grip on its
   * real upper rail. The object stands on Y = 0 and is approached from +Z.
   *
   * @param params The scene identifier and any dimensions to fix inside their
   *   bands.
   * @param seed Resolves unspecified values.
   * @returns The model declaration with its physical inputs.

   */
  export function create(
    params: AutoMovieArchetypeCrowdBarrier.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCrowdBarrier.Affordance,
    ObstacleDimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createCrowdBarrierArchetype(physical, seed),
      detail,
      FITTING_DETAILS.crowdBarrier,
    );
  }

  /**
   * The affordance id `rail`: the barrier's top rail, its axis one tube radius
   * below `height`, a bar a hand grips in a power grip round the `tube`'s
   * diameter or a person leans on. It runs the barrier's `length` less one tube
   * at each end, framed at its middle with `+Y` up and `+X` along the rail; any
   * turn about it is the same grasp. The barrier is approached from `+Z`.
   */
  export type Affordance = "rail";

  /** The dimensions the author may fix inside the producer's bands. */
  export type Dimension = "height" | "length" | "mass" | "spacing" | "tube" | "foot" | "bottomRail" | "picket";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    fixtureDrawObstacle;

  /** The parts whose color an author may choose: the tubes. */
  export type Colored = "frame";

  /** The numeric overrides and optional scene identifier. */
  export interface IParams
    extends Partial<Record<Dimension, number>>, AutoMovieArchetypeDetail.IOptions {
    readonly location?: IAutoMovieCompilerLocation;
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;

    /** Colors in place of the authored ones, by part. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    length: 2.286,
    height: 1.0922,
    tube: 0.0381,
    spacing: 0.1016,
    foot: 0.6,
    bottomRail: 0.15,
    picket: 0.016,
    mass: 13,
  } as const;

  /** Parameters for declaring a steel crowd barrier as a reusable part. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Colors in place of the authored ones, by part. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a steel crowd barrier as a reusable part exposing the `rail` grip site.
   * Supports `detail: "low"` and `detail: "high"` (capped posts, beaded rails and sleeved feet) on its use.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCrowdBarrierPart(params);
  }
}
