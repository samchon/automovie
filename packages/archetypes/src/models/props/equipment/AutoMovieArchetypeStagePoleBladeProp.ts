import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { STAGE_POLE_BLADE_PROP_KINDS } from "../../../internal/stage-prop-geometry/STAGE_POLE_BLADE_PROP_KINDS";
import { createStageWeaponPropArchetype } from "../../../internal/stage-prop-geometry/createStageWeaponPropArchetype";
import { type AutoMovieArchetypeStageWeaponProp } from "./AutoMovieArchetypeStageWeaponProp";

/** Declares a padded blade on a pole for the stage. */
export namespace AutoMovieArchetypeStagePoleBladeProp {
  /**
   * A padded blade on a pole for the stage, held in both hands.
   *
   * Its outline has marks: the `tip`, the main `edge`, the `rear` back of that edge
   * cell, and the side blade's `side-edge`. The form stands along +Y from its
   * origin.
   *
   * @param params Scene identity, size in metres and complete mass in kilograms.
   * @returns The padded prop declaration.
   */
  export function create(
    params: AutoMovieArchetypeStagePoleBladeProp.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStagePoleBladeProp.Affordance,
    AutoMovieArchetypeStagePoleBladeProp.Dimension
  > {
    return createStageWeaponPropArchetype(params, seed);
  }

  /** The sizes of `AutoMovieArchetypeStageWeaponProp.Dimension`. */
  export type Dimension = AutoMovieArchetypeStageWeaponProp.Dimension;

  /**
   * The stage weapon props' shared affordance ids, documented on
   * `AutoMovieArchetypeStageWeaponProp.Affordance`. This producer builds
   * `grip`, `grip-lower`, `grip-upper`, `shaft`, `tip`, `edge` and `rear`, and
   * `side-edge` on the side blade only.
   */
  export type Affordance = AutoMovieArchetypeStageWeaponProp.Affordance;

  /** Accepted profiles sharing this producer's geometry and actor contacts. */
  export const KINDS = STAGE_POLE_BLADE_PROP_KINDS;

  /** The selected profile within this form. */
  export type Kind =
    | "longBlade"
    | "crescentBlade"
    | "sideBlade"
    | "serpentBlade";

  /** The model identity, dimensions and this form's catalogue choices. */
  export interface IParams extends Omit<
    AutoMovieArchetypeStageWeaponProp.IParams,
    "kind"
  > {
    /** The profile with the required outline. */
    kind: Kind;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;
}
