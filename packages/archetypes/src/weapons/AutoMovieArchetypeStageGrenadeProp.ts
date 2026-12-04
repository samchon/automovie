import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeProjectile } from "./AutoMovieArchetypeProjectile";
import { ProjectileRecipe } from "../internal/stage-prop-geometry/ProjectileRecipe";
import { StageTokenConstruction } from "../internal/stage-prop-geometry/StageTokenConstruction";
import { stageTokenSphere } from "../internal/stage-prop-geometry/stageTokenSphere";

/** Public operations for Auto Movie Archetype Stage Grenade Prop. */
export namespace AutoMovieArchetypeStageGrenadeProp {
  /**
   * Rounded period stage silhouette.
   *
   * The ornamental top and round body are an inert digital model with a single
   * actor grip at the body's centre.
   *
   * @param params The scene id and this digital form's catalogue or sizing
   *   options.
   * @param seed Uses the original named draw session to resolve omitted
   *   settings.
   * @returns The digital model and its authored contact frames.
   * @throws {AutoMovieArchetypeRefusal} For inputs the selected catalogue
   *   profile cannot use.
   */
  export function create(
    params: AutoMovieArchetypeStageGrenadeProp.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStageGrenadeProp.Affordance,
    AutoMovieArchetypeStageGrenadeProp.Dimension
  > {
    return StageTokenConstruction(
      "grenade",
      params,
      seed,
      (builder, d, model) => {
        const top: number = d.length!;
        builder.rod(
          "fuze",
          d.diameter! * ProjectileRecipe.FUZE,
          AutoMovieEngineVector3.create(0, d.diameter!, 0),
          AutoMovieEngineVector3.create(0, top, 0),
          { color: "#3f4a3a" },
        );
        return stageTokenSphere(builder, d, "grenade", model);
      },
    );
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "diameter" | "length" | "mass";

  /**
   * The projectiles' shared affordance ids, documented on
   * `AutoMovieArchetypeProjectile.Affordance`. This producer builds only the
   * `body`.
   */
  export type Affordance = AutoMovieArchetypeProjectile.Affordance;

  /** The model's scene id and overrides of the diameter, length and mass. */
  export type IParams = Pick<
    AutoMovieArchetypeProjectile.IParams,
    "id" | "diameter" | "length" | "mass"
  >;
}
