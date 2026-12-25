import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { PROJECTILE_MODELS } from "../../internal/stage-prop-geometry/PROJECTILE_MODELS";
import { createProjectileArchetype } from "../../internal/projectile-geometry/createProjectileArchetype";
import type { AutoMovieArchetypeProjectile } from "./AutoMovieArchetypeProjectile";

/** Declares a field gun's iron round shot. */
export namespace AutoMovieArchetypeStageRoundProp {
  /**
   * A field gun's round shot: an iron ball on the floor, taken in two hands.
   *
   * @param params Source location, scene id and catalogue choice.
   * @param seed Resolves omitted settings.
   * @returns The stage round shot model declaration.
   */
  export function create(
    params: AutoMovieArchetypeStageRoundProp.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageRoundProp.Affordance,
    AutoMovieArchetypeStageRoundProp.Dimension
  > {
    return createProjectileArchetype(
      { ...params, kind: "roundShot" },
      seed,
    ) as IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageRoundProp.Affordance,
      AutoMovieArchetypeStageRoundProp.Dimension
    >;
  }

  /**
   * The read round shot: `sixPounder`, the 6-pdr. field gun's, and
   * `twelvePounder`, the 12-pdr. field gun's.
   */
  export type Model = keyof typeof PROJECTILE_MODELS.roundShot;

  /**
   * The dimensions this producer resolves, in metres unless kilograms or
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

  /** The model identity and this form's catalogue choices. */
  export type IParams = Pick<
    AutoMovieArchetypeProjectile.IKindParams<"roundShot">,
    | "location"
    | "id"
    | "colors"
    | "form"
    | "sizes"
    | "model"
    | "diameter"
    | "mass"
    | "material"
    | "dragCoefficient"
    | "restitution"
    | "ground"
  >;
}
