import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { createStageHammerPropArchetype } from "../../../internal/stage-prop-geometry/createStageHammerPropArchetype";
import { type AutoMovieArchetypeStageWeaponProp } from "../equipment/AutoMovieArchetypeStageWeaponProp";

/** Public operations for Auto Movie Archetype Stage Hammer Prop. */
export namespace AutoMovieArchetypeStageHammerProp {
  /**
   * A padded war hammer for the stage: a block that stands out to one side of the
   * shaft's top, over a grip for one hand.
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

  /** The sizes of `AutoMovieArchetypeStageWeaponProp.Dimension`. */
  export type Dimension = AutoMovieArchetypeStageWeaponProp.Dimension;

  /**
   * The stage weapon props' shared affordance ids, documented on
   * `AutoMovieArchetypeStageWeaponProp.Affordance`. This producer builds `grip`
   * on the shaft and the block's striking `face`.
   */
  export type Affordance = AutoMovieArchetypeStageWeaponProp.Affordance;

  /** The model's scene id and the authored height, metres. */
  export type IParams = Omit<
    AutoMovieArchetypeStageWeaponProp.IParams,
    "kind"
  >;
}
