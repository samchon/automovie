import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type AutoMovieArchetypeProjectile } from "./AutoMovieArchetypeProjectile";
import { StageTokenConstruction } from "../internal/stage-prop-geometry/StageTokenConstruction";
import { stageTokenSphere } from "../internal/stage-prop-geometry/stageTokenSphere";

/** Public operations for Auto Movie Archetype Stage Stone Prop. */
export namespace AutoMovieArchetypeStageStoneProp {
  /**
   * Stage stone silhouette.
   *
   * A stone-like digital sphere with the authored one-hand contact above the
   * support plane.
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
    params: AutoMovieArchetypeStageStoneProp.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStageStoneProp.Affordance,
    AutoMovieArchetypeStageStoneProp.Dimension
  > {
    return StageTokenConstruction("stone", params, seed, (builder, d, model) =>
      stageTokenSphere(builder, d, "stone", model),
    );
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "diameter" | "gravity" | "mass";

  /**
   * The projectiles' shared affordance ids, documented on
   * `AutoMovieArchetypeProjectile.Affordance`. This producer builds only the
   * `body`.
   */
  export type Affordance = AutoMovieArchetypeProjectile.Affordance;

  /**
   * The model's scene id and overrides of the stone's mass and `gravity`, as
   * `AutoMovieArchetypeProjectile.IParams` documents them.
   */
  export type IParams = Pick<
    AutoMovieArchetypeProjectile.IParams,
    "id" | "mass" | "gravity"
  >;
}
