import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type AutoMovieArchetypeStageWeaponProp } from "./AutoMovieArchetypeStageWeaponProp";
import { StageShaftConstruction } from "../internal/stage-prop-geometry/StageShaftConstruction";
import { StageShaftPropRecipe } from "../internal/stage-prop-geometry/StageShaftPropRecipe";

/** Public operations for Auto Movie Archetype Stage Shaft Prop. */
export namespace AutoMovieArchetypeStageShaftProp {
  /**
   * Padded shaft stage prop.
   *
   * A digital upright shaft with a solid padded outline and one primary grip
   * for actor posing.
   *
   * @param params The scene identity and optional total display height in
   *   metres, with a choice of profile.
   * @param seed Uses the original named draw session to resolve omitted
   *   settings.
   * @returns The digital model and its authored contact frames.
   * @throws {AutoMovieArchetypeRefusal} For inputs the selected catalogue
   *   profile cannot use.
   */
  export function create(
    params: AutoMovieArchetypeStageShaftProp.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStageShaftProp.Affordance,
    AutoMovieArchetypeStageShaftProp.Dimension
  > {
    const kind: AutoMovieArchetypeStageShaftProp.Kind = params.kind;
    return StageShaftConstruction(
      kind,
      params,
      seed,
      0.8,
      (builder, height) => {
        const radius: number = (kind === "shuo" ? 0.052 : 0.027) * height;
        const lower: number = (kind === "shuo" ? 0.68 : 0.78) * height;
        builder.rod(
          "ornament",
          radius,
          AutoMovieEngineVector3.create(0, lower, 0),
          AutoMovieEngineVector3.create(0, height - radius, 0),
          {
            color: "#968ccc",
            round: true,
          },
        );
        if (kind === "halberd")
          builder.rod(
            "sideOrnament",
            0.058 * height,
            AutoMovieEngineVector3.create(0, 0.83 * height, 0),
            AutoMovieEngineVector3.create(0.15 * height, 0.8 * height, 0),
            { color: "#bca6df", round: true },
          );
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
   * `AutoMovieArchetypeStageWeaponProp.Affordance`. This producer builds only
   * the shaft's `grip`.
   */
  export type Affordance = AutoMovieArchetypeStageWeaponProp.Affordance;

  /** Accepted profiles sharing this producer's geometry and actor contacts. */
  export const KINDS = StageShaftPropRecipe.KINDS;

  /** The selected profile within this form. */
  export type Kind = "pike" | "shuo" | "halberd";

  /** The model identity, dimensions and this form's catalogue choices. */
  export interface IParams extends Pick<
    AutoMovieArchetypeStageWeaponProp.IParams,
    "id" | "height"
  > {
    /** The profile with the required outline. */
    kind: Kind;
  }
}
