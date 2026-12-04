import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { type AutoMovieArchetypeStageWeaponProp } from "./AutoMovieArchetypeStageWeaponProp";
import { StageShaftConstruction } from "../internal/stage-prop-geometry/StageShaftConstruction";

/** Public operations for Auto Movie Archetype Stage Linked Prop. */
export namespace AutoMovieArchetypeStageLinkedProp {
  /**
   * Padded linked stage ornament.
   *
   * A shaft and visibly jointed distal ornament with a grip, hinge, and
   * following end mark.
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
    params: AutoMovieArchetypeStageLinkedProp.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStageLinkedProp.Affordance,
    AutoMovieArchetypeStageLinkedProp.Dimension
  > {
    return StageShaftConstruction(
      "linked",
      params,
      seed,
      0.5,
      (builder, height, shaftTop, shaftRadius) => {
        const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.create(
          0,
          shaftTop,
          0,
        );
        const radius: number = 0.11 * height;
        const centre: IAutoMovieVector3 = AutoMovieEngineVector3.create(
          0,
          height - radius,
          0,
        );
        builder.rod("connector", 0.32 * shaftRadius, pivot, centre, {
          color: "#bca6df",
        });
        builder.ball("ornament", radius, centre, { color: "#968ccc" });

        // The hinge turns about frame-local +Y, which faces out of the stage outline.
        builder.affordance({
          id: "link",
          kind: "hinge",
          frame: AutoMovieArchetypeFrame.facing(
            pivot,
            AutoMovieEngineVector3.create(0, 0, 1),
            AutoMovieEngineVector3.create(1, 0, 0),
          ),
          extent: null,
          travel: 180,
          parts: ["connector", "ornament"],
        });
        builder.affordance({
          id: "end",
          kind: "surface",
          direction: "along",
          frame: AutoMovieArchetypeFrame.upright(
            AutoMovieEngineVector3.create(0, height, 0),
          ),
          extent: null,
          rides: "link",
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
   * on the shaft, the `link` hinge at the shaft's top and the ornament's
   * `end`.
   */
  export type Affordance = AutoMovieArchetypeStageWeaponProp.Affordance;

  /** The model's scene id and an override of the prop's height, metres. */
  export type IParams = Pick<
    AutoMovieArchetypeStageWeaponProp.IParams,
    "id" | "height"
  >;
}
