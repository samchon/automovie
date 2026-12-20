import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { createStageHammerPropArchetype } from "../../../internal/stage-prop-geometry/createStageHammerPropArchetype";
import { type AutoMovieArchetypeStageWeaponProp } from "../equipment/AutoMovieArchetypeStageWeaponProp";

/** Public operations for Auto Movie Archetype Stage Hammer Prop. */
export namespace AutoMovieArchetypeStageHammerProp {
  /**
   * Padded offset stage hammer.
   *
   * A digital asymmetrical block marks the visible face above one hand contact.
   * Display height is along +Y.
   *
   * @param params Scene identity, size in metres and complete mass in kilograms.
   * @returns The padded prop declaration.
   */
  export function create(
    params: AutoMovieArchetypeStageHammerProp.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageHammerProp.Affordance,
    AutoMovieArchetypeStageHammerProp.Dimension
  > {
    return createStageHammerPropArchetype(params, seed);
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "height" | "mass";

  /**
   * The stage weapon props' shared affordance ids, documented on
   * `AutoMovieArchetypeStageWeaponProp.Affordance`. This producer builds `grip`
   * on the shaft and the block's striking `face`.
   */
  export type Affordance = AutoMovieArchetypeStageWeaponProp.Affordance;

  /** The model's scene id and the authored height, metres. */
  export type IParams = Pick<
    AutoMovieArchetypeStageWeaponProp.IParams,
    "id" | "location" | "mass" | "height"
  >;
}
