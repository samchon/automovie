import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { createStageWeaponPropArchetype } from "../../../internal/stage-prop-geometry/createStageWeaponPropArchetype";
import { type AutoMovieArchetypeStageWeaponProp } from "./AutoMovieArchetypeStageWeaponProp";

/** Public operations for Auto Movie Archetype Stage Mace Prop. */
export namespace AutoMovieArchetypeStageMaceProp {
  /**
   * Padded round-headed stage prop.
   *
   * A display form with a round ornament above a one-hand shaft grip. Its
   * origin is at the shaft base.
   *
   * @param params Scene identity, size in metres and complete mass in kilograms.
   * @returns The padded prop declaration.
   */
  export function create(
    params: AutoMovieArchetypeStageMaceProp.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageMaceProp.Affordance,
    AutoMovieArchetypeStageMaceProp.Dimension
  > {
    return createStageWeaponPropArchetype({ ...params, kind: "mace" }, seed);
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "height" | "mass";

  /**
   * The stage weapon props' shared affordance ids, documented on
   * `AutoMovieArchetypeStageWeaponProp.Affordance`. This form supplies
   * `grip`, `point` and `strike`.
   */
  export type Affordance = AutoMovieArchetypeStageWeaponProp.Affordance;

  /** The model's scene id and the authored height, metres. */
  export type IParams = Pick<
    AutoMovieArchetypeStageWeaponProp.IParams,
    "id" | "location" | "mass" | "height"
  >;
}
