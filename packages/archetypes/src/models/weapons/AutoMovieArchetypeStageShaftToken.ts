import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { PROJECTILE_MODELS } from "../../internal/stage-prop-geometry/PROJECTILE_MODELS";
import { createProjectileArchetype } from "../../internal/projectile-geometry/createProjectileArchetype";
import { STAGE_SHAFT_TOKEN_KINDS } from "../../internal/stage-prop-geometry/STAGE_SHAFT_TOKEN_KINDS";
import type { AutoMovieArchetypeProjectile } from "./AutoMovieArchetypeProjectile";

/** Declares an arrow or a crossbow bolt. */
export namespace AutoMovieArchetypeStageShaftToken {
  /**
   * An arrow or a crossbow bolt: a shaft upright on its nock, with a head and
   * feathers where it has them.
   *
   * @param params Source location, scene id, kind, catalogue choice and dimensions.
   * @param seed Resolves omitted settings.
   * @returns The shaft token model declaration.
   */
  export function create(
    params: AutoMovieArchetypeStageShaftToken.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageShaftToken.Affordance,
    AutoMovieArchetypeStageShaftToken.Dimension
  > {
    return createProjectileArchetype(
      params as AutoMovieArchetypeProjectile.IParams,
      seed,
    ) as IAutoMovieModelDeclaration<
      AutoMovieArchetypeStageShaftToken.Affordance,
      AutoMovieArchetypeStageShaftToken.Dimension
    >;
  }

  /**
   * The read shafts by kind: an arrow's `westminster`, the Westminster Abbey
   * arrow, and `az472`, Mary Rose arrow AZ472/19; a bolt's `nmm11461` and
   * `met33754`, NMM 11461 and Met 33754.
   */
  export type Model = keyof typeof PROJECTILE_MODELS.arrow | keyof typeof PROJECTILE_MODELS.bolt;

  /**
   * The dimensions this producer draws or requires, in metres unless kilograms
   * or dimensionless.
   */
  export type Dimension =
    | "diameter"
    | "head"
    | "headWidth"
    | "headMass"
    | AutoMovieArchetypeProjectile.FeatherDimension
    | "length"
    | "mass"
    | "pinch"
    | "dragCoefficient";

  /**
   * The projectiles' shared affordance ids, documented on
   * `AutoMovieArchetypeProjectile.Affordance`. This producer builds `shaft`,
   * `tip`, `nock` and `nockGrip`.
   */
  export type Affordance = AutoMovieArchetypeProjectile.Affordance;

  /** Accepted profiles sharing this producer's geometry and actor contacts. */
  export const KINDS = STAGE_SHAFT_TOKEN_KINDS;

  /** The selected profile within this form. */
  export type Kind = "arrow" | "bolt";

  /** The model identity, dimensions and this form's catalogue choices. */
  export type IParams =
    | Pick<
        AutoMovieArchetypeProjectile.IKindParams<"arrow">,
        | "location"
        | "form"
        | "id"
        | "colors"
        | "kind"
        | "sizes"
        | "model"
        | "length"
        | "diameter"
        | "head"
        | "headWidth"
        | "headMass"
        | "fletching"
        | "mass"
        | "pinch"
        | "dragCoefficient"
        | "material"
        | "ground"
      >
    | Pick<
        AutoMovieArchetypeProjectile.IKindParams<"bolt">,
        | "location"
        | "form"
        | "id"
        | "colors"
        | "kind"
        | "sizes"
        | "model"
        | "length"
        | "diameter"
        | "head"
        | "headWidth"
        | "headMass"
        | "fletching"
        | "mass"
        | "pinch"
        | "dragCoefficient"
        | "material"
        | "ground"
      >;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;
}
