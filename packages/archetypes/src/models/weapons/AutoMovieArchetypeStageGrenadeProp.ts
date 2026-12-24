import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { createProjectileArchetype } from "../../internal/projectile-geometry/createProjectileArchetype";
import type { AutoMovieArchetypeProjectile } from "./AutoMovieArchetypeProjectile";

/** Public operations for Auto Movie Archetype Stage Grenade Prop. */
export namespace AutoMovieArchetypeStageGrenadeProp {
  /**
   * A hand grenade: a steel ball with its fuze on top, held in one hand.
   *
   * @param params Source location, scene id and grenade dimensions.
   * @param seed Resolves omitted settings.
   * @returns The stage grenade model declaration.
   */
  export function create(
    params: AutoMovieArchetypeStageGrenadeProp.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageGrenadeProp.Affordance,
    AutoMovieArchetypeStageGrenadeProp.Dimension
  > {
    return createProjectileArchetype(
      { ...params, kind: "grenade" },
      seed,
    ) as IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageGrenadeProp.Affordance,
      AutoMovieArchetypeStageGrenadeProp.Dimension
    >;
  }

  /**
   * The dimensions this producer draws or requires, in metres unless kilograms
   * or dimensionless.
   */
  export type Dimension =
    | "diameter"
    | "length"
    | "mass"
    | "fuzeRadius"
    | "dragCoefficient"
    | "restitution";

  /**
   * The projectiles' shared affordance ids, documented on
   * `AutoMovieArchetypeProjectile.Affordance`. This producer builds only the
   * `body`.
   */
  export type Affordance = AutoMovieArchetypeProjectile.Affordance;

  /** The model's source location, scene id and grenade parameters. */
  export type IParams = Pick<
    AutoMovieArchetypeProjectile.IKindParams<"grenade">,
    | "location"
    | "id"
    | "form"
    | "sizes"
    | "material"
    | "grip"
    | "diameter"
    | "length"
    | "mass"
    | "fuzeRadius"
    | "dragCoefficient"
    | "restitution"
    | "ground"
  >;
}
