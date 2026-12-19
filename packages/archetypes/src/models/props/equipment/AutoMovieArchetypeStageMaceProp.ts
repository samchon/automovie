import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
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
   * @param params The scene identity and optional total display height in
   *   metres.
   * @param seed Resolves omitted settings.
   * @returns The admitted screen prop or findings about the authored inputs.
   */
  export function create(
    params: AutoMovieArchetypeStageMaceProp.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeStageMaceProp.Affordance,
    AutoMovieArchetypeStageMaceProp.Dimension
  > {
    return createStageWeaponPropArchetype({ ...params, kind: "mace" }, seed);
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "height";

  /**
   * The stage weapon props' shared affordance ids, documented on
   * `AutoMovieArchetypeStageWeaponProp.Affordance`. This form supplies
   * `grip`, `point` and `strike`.
   */
  export type Affordance = AutoMovieArchetypeStageWeaponProp.Affordance;

  /** The model's scene id and an override of the prop's height, metres. */
  export type IParams = Pick<
    AutoMovieArchetypeStageWeaponProp.IParams,
    "id" | "height"
  >;
}
