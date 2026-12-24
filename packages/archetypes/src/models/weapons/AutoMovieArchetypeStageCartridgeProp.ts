import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { createProjectileArchetype } from "../../internal/projectile-geometry/createProjectileArchetype";
import type { AutoMovieArchetypeProjectile } from "./AutoMovieArchetypeProjectile";

/** Public operations for Auto Movie Archetype Stage Cartridge Prop. */
export namespace AutoMovieArchetypeStageCartridgeProp {
  /**
   * Paper cylinder stage silhouette.
   *
   * A display cylinder with a precision hand contact at mid-height and an end
   * mark along +Y.
   *
   * @param params Source location, scene id and measured cartridge dimensions.
   * @param seed Resolves omitted settings.
   * @returns The stage cartridge model declaration.
   */
  export function create(
    params: AutoMovieArchetypeStageCartridgeProp.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageCartridgeProp.Affordance,
    AutoMovieArchetypeStageCartridgeProp.Dimension
  > {
    return createProjectileArchetype(
      { ...params, kind: "cartridge" },
      seed,
    ) as IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageCartridgeProp.Affordance,
      AutoMovieArchetypeStageCartridgeProp.Dimension
    >;
  }

  /**
   * The dimensions this producer draws or requires, in metres unless kilograms.
   */
  export type Dimension = "diameter" | "length" | "mass";

  /**
   * The projectiles' shared affordance ids, documented on
   * `AutoMovieArchetypeProjectile.Affordance`. This producer builds `grip` and
   * `end`.
   */
  export type Affordance = AutoMovieArchetypeProjectile.Affordance;

  /** The model's source location, scene id and cartridge dimensions. */
  export type IParams = Pick<
    AutoMovieArchetypeProjectile.IKindParams<"cartridge">,
    "location" | "id" | "sizes" | "material" | "diameter" | "length" | "mass"
  >;
}
