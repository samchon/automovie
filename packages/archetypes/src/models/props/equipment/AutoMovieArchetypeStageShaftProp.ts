import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { STAGE_SHAFT_PROP_KINDS } from "../../../internal/stage-prop-geometry/STAGE_SHAFT_PROP_KINDS";
import { createStageWeaponPropArchetype } from "../../../internal/stage-prop-geometry/createStageWeaponPropArchetype";
import { type AutoMovieArchetypeStageWeaponProp } from "./AutoMovieArchetypeStageWeaponProp";

/** Public operations for Auto Movie Archetype Stage Shaft Prop. */
export namespace AutoMovieArchetypeStageShaftProp {
  /**
   * Padded shaft stage prop.
   *
   * A digital upright shaft with a solid padded outline and one primary grip
   * for actor posing.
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

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "height" | "mass";

  /**
   * The stage weapon props' shared affordance ids, documented on
   * `AutoMovieArchetypeStageWeaponProp.Affordance`. This producer builds only
   * the shaft's `grip`.
   */
  export type Affordance = AutoMovieArchetypeStageWeaponProp.Affordance;

  /** Accepted profiles sharing this producer's geometry and actor contacts. */
  export const KINDS = STAGE_SHAFT_PROP_KINDS;

  /** The selected profile within this form. */
  export type Kind = "pike" | "shuo" | "halberd";

  /** The model identity, dimensions and this form's catalogue choices. */
  export interface IParams extends Pick<
    AutoMovieArchetypeStageWeaponProp.IParams,
    "id" | "location" | "mass" | "height"
  > {
    /** The profile with the required outline. */
    kind: Kind;
  }
}
