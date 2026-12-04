import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type AutoMovieArchetypeProjectile } from "./AutoMovieArchetypeProjectile";
import { StageTokenConstruction } from "../internal/stage-prop-geometry/StageTokenConstruction";
import { stageTokenSphere } from "../internal/stage-prop-geometry/stageTokenSphere";

/** Public operations for Auto Movie Archetype Stage Ball Prop. */
export namespace AutoMovieArchetypeStageBallProp {
  /**
   * Small round display token.
   *
   * A sphere resting on the floor below a single precision handle at its
   * centre.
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
    params: AutoMovieArchetypeStageBallProp.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStageBallProp.Affordance,
    AutoMovieArchetypeStageBallProp.Dimension
  > {
    return StageTokenConstruction("ball", params, seed, (builder, d, model) =>
      stageTokenSphere(builder, d, "ball", model),
    );
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "diameter" | "mass";

  /**
   * The projectiles' shared affordance ids, documented on
   * `AutoMovieArchetypeProjectile.Affordance`. This producer builds only the
   * `body`.
   */
  export type Affordance = AutoMovieArchetypeProjectile.Affordance;

  /** The model's scene id and overrides of the ball's diameter and mass. */
  export type IParams = Pick<
    AutoMovieArchetypeProjectile.IParams,
    "id" | "diameter" | "mass"
  >;
}
