import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeSnorkelData } from "../internal/wearable-geometry/AutoMovieArchetypeSnorkelData";

import { createSnorkelArchetype } from "../internal/handheld-accessories/createSnorkelArchetype";

/** Constructs the snorkel archetype from its recipe. */
export namespace AutoMovieArchetypeSnorkel {
  /**
   * Build a snorkel with a mouthpiece and a vertical tube beside the head.
   *
   * Mount it by the `wear` socket at the local origin, with `+Z` facing out of
   * the mouth. The barrel rises along local `+Y`. The `top` socket marks its
   * open end. When staging breathing through the mounted snorkel, keep the
   * posed `top` above the world water plane.
   *
   * @param params Optional subject ID and fixed dimensions.
   * @param seed Draws omitted dimensions within their bands. Omit it to use a
   *   0.36 m barrel and 0.15 kg mass.
   * @returns The snorkel with its mounting and open-end sockets.
   * @throws {AutoMovieArchetypeRefusal} For a fixed value outside its band.
   */
  export function create(
    params: AutoMovieArchetypeSnorkel.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeSnorkel.Affordance,
    AutoMovieArchetypeSnorkel.Dimension
  > {
    return createSnorkelArchetype(params, seed);
  }

  /* The snorkel's dimensions and socket. */
  /** `wear` is the mouthpiece socket. `top` marks the barrel's open end. */
  export type Affordance = "wear" | "top";

  /** Barrel rise in metres and snorkel mass in kilograms. */
  export type Dimension = "length" | "mass";

  /** Optional scene ID and fixed values within the snorkel's dimension bands. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Scene subject ID. Defaults to `snorkel`. */
    id?: string;
  }

  /** Units for the tube's vertical rise and mass. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    mass: "kg",
  };

  /** Staging bands for the rise and mass of one snorkel. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    length: AutoMovieArchetypeBand.metres(
      0.32,
      0.4,
      AutoMovieArchetypeSnorkelData.STAGED,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.1,
      0.2,
      AutoMovieArchetypeSnorkelData.STAGED,
      true,
    ),
  };
}
