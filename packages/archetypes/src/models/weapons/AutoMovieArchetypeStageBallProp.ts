import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { createProjectileArchetype } from "../../internal/projectile-geometry/createProjectileArchetype";
import type { AutoMovieArchetypeProjectile } from "./AutoMovieArchetypeProjectile";

/** Public operations for Auto Movie Archetype Stage Ball Prop. */
export namespace AutoMovieArchetypeStageBallProp {
  /**
   * A musket ball: a lead sphere on the floor, taken between the fingertips.
   *
   * @param params Source location, scene id and measured ball dimensions.
   * @param seed Resolves omitted settings.
   * @returns The stage ball model declaration.
   */
  export function create(
    params: AutoMovieArchetypeStageBallProp.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageBallProp.Affordance,
    AutoMovieArchetypeStageBallProp.Dimension
  > {
    return createProjectileArchetype(
      { ...params, kind: "ball" },
      seed,
    ) as IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageBallProp.Affordance,
      AutoMovieArchetypeStageBallProp.Dimension
    >;
  }

  /**
   * The dimensions this producer accepts, in metres unless kilograms or
   * dimensionless.
   */
  export type Dimension =
    | "diameter"
    | "mass"
    | "dragCoefficient"
    | "restitution";

  /**
   * The projectiles' shared affordance ids, documented on
   * `AutoMovieArchetypeProjectile.Affordance`. This producer builds only the
   * `body`.
   */
  export type Affordance = AutoMovieArchetypeProjectile.Affordance;

  /** The model's source location, scene id and measured ball parameters. */
  export type IParams = Pick<
    AutoMovieArchetypeProjectile.IKindParams<"ball">,
    | "location"
    | "id"
    | "form"
    | "material"
    | "grip"
    | "diameter"
    | "mass"
    | "dragCoefficient"
    | "restitution"
  >;
}
