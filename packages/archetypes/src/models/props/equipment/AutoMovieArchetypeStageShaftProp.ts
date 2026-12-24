import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { STAGE_SHAFT_PROP_KINDS } from "../../../internal/stage-prop-geometry/STAGE_SHAFT_PROP_KINDS";
import { createStageWeaponPropArchetype } from "../../../internal/stage-prop-geometry/createStageWeaponPropArchetype";
import { type AutoMovieArchetypeStageWeaponProp } from "./AutoMovieArchetypeStageWeaponProp";

/** Public operations for Auto Movie Archetype Stage Shaft Prop. */
export namespace AutoMovieArchetypeStageShaftProp {
  /**
   * Padded shaft stage prop.
   *
   * A digital upright shaft with a solid padded head and one primary grip for
   * actor posing. A halberd has an axe and a hook beside its head.
   *
   * @param params Scene identity, size in metres and complete mass in kilograms.
   * @returns The padded prop declaration.
   */
  export function create(
    params: AutoMovieArchetypeStageShaftProp.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageShaftProp.Affordance,
    AutoMovieArchetypeStageShaftProp.Dimension
  > {
    return createStageWeaponPropArchetype(params, seed);
  }

  /** The sizes of `AutoMovieArchetypeStageWeaponProp.Dimension`. */
  export type Dimension = AutoMovieArchetypeStageWeaponProp.Dimension;

  /**
   * The stage weapon props' shared affordance ids, documented on
   * `AutoMovieArchetypeStageWeaponProp.Affordance`. This producer builds
   * the shaft's `grip` and the head's `point`, and on a halberd the axe's
   * `edge` and the hook's `rear`.
   */
  export type Affordance = AutoMovieArchetypeStageWeaponProp.Affordance;

  /** Accepted profiles sharing this producer's geometry and actor contacts. */
  export const KINDS = STAGE_SHAFT_PROP_KINDS;

  /** The selected profile within this form. */
  export type Kind = "pike" | "shuo" | "halberd";

  /** The model identity, dimensions and this form's catalogue choices. */
  export interface IParams extends Omit<
    AutoMovieArchetypeStageWeaponProp.IParams,
    "kind"
  > {
    /** The profile with the required outline. */
    kind: Kind;
  }
}
