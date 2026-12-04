import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type AutoMovieArchetypeStageWeaponProp } from "./AutoMovieArchetypeStageWeaponProp";
import { StageShaftPropRecipe } from "../internal/stage-prop-geometry/StageShaftPropRecipe";

import { createStageShaftPropArchetype } from "../internal/stage-prop-geometry/createStageShaftPropArchetype";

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
    return createStageShaftPropArchetype(params, seed);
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
