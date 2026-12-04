import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { type AutoMovieArchetypeStageWeaponProp } from "./AutoMovieArchetypeStageWeaponProp";
import { StageShaftConstruction } from "../internal/stage-prop-geometry/StageShaftConstruction";

/** Public operations for Auto Movie Archetype Stage Hammer Prop. */
export namespace AutoMovieArchetypeStageHammerProp {
  /**
   * Padded offset stage hammer.
   *
   * A digital asymmetrical block marks the visible face above one hand contact.
   * Display height is along +Y.
   *
   * @param params The scene identity and optional total display height in
   *   metres.
   * @param seed Uses the original named draw session to resolve omitted
   *   settings.
   * @returns The digital model and its authored contact frames.
   * @throws {AutoMovieArchetypeRefusal} For inputs the selected catalogue
   *   profile cannot use.
   */
  export function create(
    params: AutoMovieArchetypeStageHammerProp.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStageHammerProp.Affordance,
    AutoMovieArchetypeStageHammerProp.Dimension
  > {
    return StageShaftConstruction(
      "offsetHammer",
      params,
      seed,
      0.8,
      (builder, height) => {
        const width: number = 0.24 * height;
        const centre: number = 0.06 * height;
        builder.box(
          "ornament",
          AutoMovieEngineVector3.create(width, 0.2 * height, 0.095 * height),
          AutoMovieEngineVector3.create(centre, 0.9 * height, 0),
          { color: "#968ccc" },
        );
        builder.affordance({
          id: "face",
          kind: "surface",
          direction: "normal",
          frame: AutoMovieArchetypeFrame.facing(
            AutoMovieEngineVector3.create(centre + width / 2, 0.9 * height, 0),
            AutoMovieEngineVector3.create(1, 0, 0),
            AutoMovieEngineVector3.create(0, 0, 1),
          ),
          extent: null,
        });
      },
    );
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "height";

  /**
   * The stage weapon props' shared affordance ids, documented on
   * `AutoMovieArchetypeStageWeaponProp.Affordance`. This producer builds `grip`
   * on the shaft and the block's striking `face`.
   */
  export type Affordance = AutoMovieArchetypeStageWeaponProp.Affordance;

  /** The model's scene id and an override of the prop's height, metres. */
  export type IParams = Pick<
    AutoMovieArchetypeStageWeaponProp.IParams,
    "id" | "height"
  >;
}
