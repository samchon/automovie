import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type AutoMovieArchetypeStageWeaponProp } from "./AutoMovieArchetypeStageWeaponProp";

import { createStageMacePropArchetype } from "../internal/stage-prop-geometry/createStageMacePropArchetype";

/** Public operations for Auto Movie Archetype Stage Mace Prop. */
export namespace AutoMovieArchetypeStageMaceProp {
  /**
   * Padded round-headed stage prop.
   *
   * A display form with a round ornament above a one-hand shaft grip. Its
   * origin is at the shaft base.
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
    params: AutoMovieArchetypeStageMaceProp.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStageMaceProp.Affordance,
    AutoMovieArchetypeStageMaceProp.Dimension
  > {
    return createStageMacePropArchetype(params, seed);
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

  /** The model's scene id and an override of the prop's height, metres. */
  export type IParams = Pick<
    AutoMovieArchetypeStageWeaponProp.IParams,
    "id" | "height"
  >;
}
