import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { createStageWeaponPropArchetype } from "../../../internal/stage-prop-geometry/createStageWeaponPropArchetype";
import { type AutoMovieArchetypeStageWeaponProp } from "./AutoMovieArchetypeStageWeaponProp";

/** Public operations for Auto Movie Archetype Stage Linked Prop. */
export namespace AutoMovieArchetypeStageLinkedProp {
  /**
   * Padded linked stage ornament.
   *
   * A shaft and a ball on two hinged links, with a grip and an end mark that
   * follows the ball.
   *
   * @param params Scene identity, size in metres and complete mass in kilograms.
   * @returns The padded prop declaration.
   */
  export function create(
    params: AutoMovieArchetypeStageLinkedProp.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageLinkedProp.Affordance,
    AutoMovieArchetypeStageLinkedProp.Dimension
  > {
    return createStageWeaponPropArchetype({ ...params, kind: "linked" }, seed);
  }

  /** The sizes of `AutoMovieArchetypeStageWeaponProp.Dimension`. */
  export type Dimension = AutoMovieArchetypeStageWeaponProp.Dimension;

  /**
   * The stage weapon props' shared affordance ids, documented on
   * `AutoMovieArchetypeStageWeaponProp.Affordance`. This producer builds `grip`
   * on the shaft, the `link` hinge at the shaft's top, `link-end` between the
   * two links and the ornament's `end`.
   */
  export type Affordance = AutoMovieArchetypeStageWeaponProp.Affordance;

  /** The model's scene id and the authored height, metres. */
  export type IParams = Omit<
    AutoMovieArchetypeStageWeaponProp.IParams,
    "kind"
  >;
}
