import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { createProjectileArchetype } from "../../internal/projectile-geometry/createProjectileArchetype";
import type { AutoMovieArchetypeProjectile } from "./AutoMovieArchetypeProjectile";

/** Public operations for Auto Movie Archetype Stage Stone Prop. */
export namespace AutoMovieArchetypeStageStoneProp {
  /**
   * A throwing stone: a granite sphere on the ground, held in one hand, whose
   * diameter follows from its mass and specific gravity.
   *
   * @param params Source location, scene id and optional mass or gravity overrides.
   * @param seed Resolves omitted banded dimensions.
   * @returns The stage stone model declaration.
   */
  export function create(
    params: AutoMovieArchetypeStageStoneProp.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageStoneProp.Affordance,
    AutoMovieArchetypeStageStoneProp.Dimension
  > {
    return createProjectileArchetype(
      { ...params, kind: "stone" },
      seed,
    ) as IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageStoneProp.Affordance,
      AutoMovieArchetypeStageStoneProp.Dimension
    >;
  }

  /**
   * The dimensions this producer draws or derives, in metres unless kilograms
   * or dimensionless.
   */
  export type Dimension =
    | "diameter"
    | "gravity"
    | "mass"
    | "dragCoefficient"
    | "restitution";

  /**
   * The projectiles' shared affordance ids, documented on
   * `AutoMovieArchetypeProjectile.Affordance`. This producer builds only the
   * `body`.
   */
  export type Affordance = AutoMovieArchetypeProjectile.Affordance;

  /**
   * The model's source location, scene id and overrides of the stone's mass,
   * specific gravity or flight parameters.
   */
  export type IParams = Pick<
    AutoMovieArchetypeProjectile.IKindParams<"stone">,
    | "location"
    | "id"
    | "form"
    | "sizes"
    | "material"
    | "grip"
    | "mass"
    | "gravity"
    | "dragCoefficient"
    | "restitution"
    | "ground"
  >;
}
