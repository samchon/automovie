import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type AutoMovieArchetypeStageWeaponProp } from "./AutoMovieArchetypeStageWeaponProp";
import { StagePoleBladePropRecipe } from "../internal/stage-prop-geometry/StagePoleBladePropRecipe";

import {
  createStagePoleBladePropArchetype,
} from "../internal/stage-prop-geometry/stagePoleBladePropOperations";

/** Public operations for Auto Movie Archetype Stage Pole Blade Prop. */
export namespace AutoMovieArchetypeStagePoleBladeProp {
  /**
   * Padded pole-blade silhouette.
   *
   * Independent stage profiles share a shaft, two actor grip marks and visible
   * outline marks: the `tip`, the main `edge`, the `rear` back of that edge
   * cell, and the side blade's `side-edge`. The form stands along +Y from its
   * origin.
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
    params: AutoMovieArchetypeStagePoleBladeProp.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStagePoleBladeProp.Affordance,
    AutoMovieArchetypeStagePoleBladeProp.Dimension
  > {
    return createStagePoleBladePropArchetype(params, seed);
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "height";

  /**
   * The stage weapon props' shared affordance ids, documented on
   * `AutoMovieArchetypeStageWeaponProp.Affordance`. This producer builds
   * `grip`, `grip-lower`, `grip-upper`, `shaft`, `tip`, `edge` and `rear`, and
   * `side-edge` on the side blade only.
   */
  export type Affordance = AutoMovieArchetypeStageWeaponProp.Affordance;

  /** Accepted profiles sharing this producer's geometry and actor contacts. */
  export const KINDS = StagePoleBladePropRecipe.KINDS;

  /** The selected profile within this form. */
  export type Kind =
    | "longBlade"
    | "crescentBlade"
    | "sideBlade"
    | "serpentBlade";

  /** The model identity, dimensions and this form's catalogue choices. */
  export interface IParams extends Pick<
    AutoMovieArchetypeStageWeaponProp.IParams,
    "id" | "height"
  > {
    /** The profile with the required outline. */
    kind: Kind;
  }
}
