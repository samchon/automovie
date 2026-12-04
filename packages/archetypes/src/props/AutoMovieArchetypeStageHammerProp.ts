import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type AutoMovieArchetypeStageWeaponProp } from "./AutoMovieArchetypeStageWeaponProp";

import { createStageHammerPropArchetype } from "../internal/stage-prop-geometry/createStageHammerPropArchetype";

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
    params: AutoMovieArchetypeStageHammerProp.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStageHammerProp.Affordance,
    AutoMovieArchetypeStageHammerProp.Dimension
  > {
    return createStageHammerPropArchetype(params, seed);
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
