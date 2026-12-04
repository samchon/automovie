import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type AutoMovieArchetypeStageBladeProp } from "./AutoMovieArchetypeStageBladeProp";
import { StageBladeConstruction } from "../internal/stage-prop-geometry/StageBladeConstruction";
import { StagePracticeSwordPropRecipe } from "../internal/stage-prop-geometry/StagePracticeSwordPropRecipe";

/** Public operations for Auto Movie Archetype Stage Practice Sword Prop. */
export namespace AutoMovieArchetypeStagePracticeSwordProp {
  /**
   * Padded practice sword silhouette.
   *
   * A digital training-sword silhouette with a padded cap, visible binding and
   * a long two-hand grip along +Y. It declares its point and the edge of its
   * monouchi, the striking part.
   *
   * @param params The scene identity and optional display length in metres.
   * @param seed Uses the original named draw session to resolve omitted
   *   settings.
   * @returns The digital model and its authored contact frames.
   * @throws {AutoMovieArchetypeRefusal} For inputs the selected catalogue
   *   profile cannot use.
   */
  export function create(
    params: AutoMovieArchetypeStagePracticeSwordProp.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStagePracticeSwordProp.Affordance,
    AutoMovieArchetypeStagePracticeSwordProp.Dimension
  > {
    return StageBladeConstruction(
      "shinai",
      params,
      seed,
      true,
      (builder, profile) => {
        StageBladeConstruction.roundGuard(builder, profile);
        const { length, shaftRadius }: StageBladeConstruction.IProfile =
          profile;
        builder.rod(
          "binding",
          shaftRadius + 0.003,
          AutoMovieEngineVector3.create(0, 0.74 * length, 0),
          AutoMovieEngineVector3.create(0, 0.77 * length, 0),
          { color: "#fff0b2" },
        );
      },
      StagePracticeSwordPropRecipe.EDGE,
    );
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "length";

  /**
   * The affordance ids. The sword stands along `+Y` from the handle's end at
   * the origin:
   *
   * - `grip`: the handle from its end, a handle both hands hold in a two-hand
   *   grip, framed at its middle with `+X` up the sword and `+Y` toward `-Z`;
   *   any turn about it is the same grasp.
   * - `point`: the end cap's tip at the sword's `length`, a working surface whose
   *   `+Y` runs out along the sword, where a thrust lands.
   * - `edge`: the striking part on the `+Z` side, from `EDGE`'s start (0.77 of
   *   the length) to the tip, a ledge as long as that part whose `+Y` faces out
   *   along `+Z` and whose `+X` runs up the sword.
   */
  export type Affordance = "grip" | "point" | "edge";

  /**
   * The striking part as shares of the length from the handle's end: the
   * monouchi, from the nakayui binding at 0.77 to the tip (FIK, The Regulations
   * of Kendo Shiai and Shinpan, 2023 revision, Article 13: the datotsu-bu is
   * the jin-bu of the monouchi).
   */
  export const EDGE: StageBladeConstruction.Span =
    StagePracticeSwordPropRecipe.EDGE;

  /** The model's scene id and an override of the prop's length, metres. */
  export type IParams = Pick<
    AutoMovieArchetypeStageBladeProp.IParams,
    "id" | "length"
  >;
}
