import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { type AutoMovieArchetypeProjectile } from "./AutoMovieArchetypeProjectile";
import { StageTokenConstruction } from "../internal/stage-prop-geometry/StageTokenConstruction";

/** Public operations for Auto Movie Archetype Stage Cartridge Prop. */
export namespace AutoMovieArchetypeStageCartridgeProp {
  /**
   * Paper cylinder stage silhouette.
   *
   * A display cylinder with a precision hand contact at mid-height and an end
   * mark along +Y.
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
    params: AutoMovieArchetypeStageCartridgeProp.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStageCartridgeProp.Affordance,
    AutoMovieArchetypeStageCartridgeProp.Dimension
  > {
    return StageTokenConstruction("cartridge", params, seed, (builder, d) => {
      const r: number = d.diameter! / 2;
      builder.rod(
        "paper",
        r,
        AutoMovieEngineVector3.create(0, 0, 0),
        AutoMovieEngineVector3.create(0, d.length!, 0),
        {
          color: "#d8cfb8",
        },
      );
      builder.affordance({
        id: "grip",
        kind: "handle",
        symmetry: "round",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(0, d.length! / 2, 0),
          AutoMovieEngineVector3.create(0, 0, -1),
          AutoMovieEngineVector3.create(0, 1, 0),
        ),
        extent: null,
        grip: "precision",
        aperture: d.diameter!,
      });
      builder.affordance({
        id: "end",
        kind: "surface",
        direction: "along",
        frame: AutoMovieArchetypeFrame.upright(
          AutoMovieEngineVector3.create(0, d.length!, 0),
        ),
        extent: null,
      });
      return builder.build(d.mass!);
    });
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "diameter" | "length" | "mass";

  /**
   * The projectiles' shared affordance ids, documented on
   * `AutoMovieArchetypeProjectile.Affordance`. This producer builds `grip` and
   * `end`.
   */
  export type Affordance = AutoMovieArchetypeProjectile.Affordance;

  /** The model's scene id and overrides of the diameter, length and mass. */
  export type IParams = Pick<
    AutoMovieArchetypeProjectile.IParams,
    "id" | "diameter" | "length" | "mass"
  >;
}
