import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { SNORKEL_UNITS } from "../../../internal/handheld-accessories/SNORKEL_UNITS";
import { createSnorkelArchetype } from "../../../internal/handheld-accessories/createSnorkelArchetype";

/** Constructs the snorkel archetype from its recipe. */
export namespace AutoMovieArchetypeSnorkel {
  /**
   * Build a snorkel with a mouthpiece and a vertical tube beside the head.
   *
   * Mount it by the `wear` socket at the local origin, with `+Z` facing out of
   * the mouth. The barrel rises along local `+Y`. The `top` socket marks its
   * open end, and air passes from the one to the other. When staging breathing through the mounted snorkel, keep the
   * posed `top` above the world water plane.
   *
   * @param params Source location, optional subject ID and authored dimensions.
   * @param seed Optional stream identity for a surrounding composition.
   * @returns The snorkel declaration.
   */
  export function create(
    params: AutoMovieArchetypeSnorkel.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSnorkel.Affordance,
    AutoMovieArchetypeSnorkel.Dimension
  > {
    return createSnorkelArchetype(params, seed);
  }

  /* The snorkel's dimensions and socket. */
  /** `wear` is the mouthpiece socket. `top` marks the barrel's open end. */
  export type Affordance = "wear" | "top";

  /**
   * Barrel rise `length`, outer `diameter` and `bore` of the tube, the
   * mouthpiece's `reach` from the mouth, all in metres, and the mass in
   * kilograms.
   */
  export type Dimension = "length" | "diameter" | "bore" | "reach" | "mass";

  /**
   * Source location, optional scene ID and authored snorkel dimensions. The tube
   * is 22 mm wide with a 19 mm passage and the mouthpiece reaches 50 mm unless
   * the author states others.
   */
  export interface IParams
    extends
      Record<"length" | "mass", number>,
      Partial<Record<"diameter" | "bore" | "reach", number>> {
    /** Authoring source location. */
    location?: IAutoMovieCompilerLocation;

    /** Scene subject ID. Defaults to `snorkel`. */
    id?: string;
  }

  /** Units for the tube's vertical rise and mass. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = SNORKEL_UNITS;
}
