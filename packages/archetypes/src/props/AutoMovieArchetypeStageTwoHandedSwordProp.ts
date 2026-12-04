import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type AutoMovieArchetypeStageBladeProp } from "./AutoMovieArchetypeStageBladeProp";
import { StageBladeConstruction } from "../internal/stage-prop-geometry/StageBladeConstruction";

/** Public operations for Auto Movie Archetype Stage Two Handed Sword Prop. */
export namespace AutoMovieArchetypeStageTwoHandedSwordProp {
  /**
   * Padded two-handed sword silhouette.
   *
   * A long padded silhouette with a visible crossguard and a two-hand grip
   * extending along +Y from the model origin.
   *
   * @param params The scene identity and optional display length in metres.
   * @param seed Uses the original named draw session to resolve omitted
   *   settings.
   * @returns The digital model and its authored contact frames.
   * @throws {AutoMovieArchetypeRefusal} For inputs the selected catalogue
   *   profile cannot use.
   */
  export function create(
    params: AutoMovieArchetypeStageTwoHandedSwordProp.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStageTwoHandedSwordProp.Affordance,
    AutoMovieArchetypeStageTwoHandedSwordProp.Dimension
  > {
    return StageBladeConstruction(
      "longsword",
      params,
      seed,
      true,
      (builder, { gripLength, guardRadius, guardDepth }) => {
        builder.rod(
          "guard",
          guardDepth,
          AutoMovieEngineVector3.create(-guardRadius, gripLength, 0),
          AutoMovieEngineVector3.create(guardRadius, gripLength, 0),
          { color: "#6f6687", round: true },
        );
      },
    );
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "length";

  /**
   * The stage blades' shared affordance ids, documented on
   * `AutoMovieArchetypeStageBladeProp.Affordance`. This producer builds the
   * `grip`, held in two hands, and the `point`; it declares no `edge`.
   */
  export type Affordance = AutoMovieArchetypeStageBladeProp.Affordance;

  /** The model's scene id and an override of the prop's length, metres. */
  export type IParams = Pick<
    AutoMovieArchetypeStageBladeProp.IParams,
    "id" | "length"
  >;
}
