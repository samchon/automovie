import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeBalanceBeamData } from "../internal/balance-apparatus/AutoMovieArchetypeBalanceBeamData";

import { createBalanceBeamArchetype } from "../internal/balance-apparatus/createBalanceBeamArchetype";

/** Constructs the balance beam archetype from its recipe. */
export namespace AutoMovieArchetypeBalanceBeam {
  /**
   * A competition balance beam with a narrow flat bearing surface, shaped sides
   * and two floor stands. The beam runs along Z with its base at floor level
   * and its top socket at the centre of the bearing surface.
   *
   * @param params Fixed dimensions within the admitted model bands and its id.
   * @param seed Draws any unspecified size inside its band; absent selects the
   *   midpoint.
   * @returns A beam whose collision hull and bearing surface share the same
   *   corners.
   * @throws {AutoMovieArchetypeRefusal} When a fixed dimension lies outside its
   *   band.
   */
  export function create(
    params: AutoMovieArchetypeBalanceBeam.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeBalanceBeam.Affordance,
    AutoMovieArchetypeBalanceBeam.Dimension
  > {
    return createBalanceBeamArchetype(params, seed);
  }

  /* Companion dimensions and support for the competition balance beam. */
  /**
   * The affordance id `surface`: the beam's flat top, where a gymnast's feet
   * and hands land, an unrotated frame at its middle `height` above the floor
   * with `+Y` up. It is the top's `width` across along `X` and the beam's
   * `length` along `Z`.
   */
  export type Affordance = "surface";

  /**
   * Length along Z, top height, top width, section width and depth, and total
   * mass.
   */
  export type Dimension =
    | "length"
    | "height"
    | "width"
    | "sectionWidth"
    | "sectionDepth"
    | "mass";

  /** Fixed dimension overrides and the scene model id. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Model id, defaulting to the producer id. */
    id?: string;
  }

  /** Metres for geometry and kilograms for model mass. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    height: "m",
    width: "m",
    sectionWidth: "m",
    sectionDepth: "m",
    mass: "kg",
  };

  /** Competition tolerances and a provisional mass for the coarse model. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    length: AutoMovieArchetypeBand.metres(
      4.99,
      5.01,
      AutoMovieArchetypeBalanceBeamData.NORMS,
    ),
    height: AutoMovieArchetypeBand.metres(
      1.24,
      1.26,
      AutoMovieArchetypeBalanceBeamData.NORMS,
    ),
    width: AutoMovieArchetypeBand.metres(
      0.095,
      0.105,
      AutoMovieArchetypeBalanceBeamData.NORMS,
    ),
    sectionWidth: AutoMovieArchetypeBand.metres(
      0.125,
      0.135,
      AutoMovieArchetypeBalanceBeamData.NORMS,
    ),
    sectionDepth: AutoMovieArchetypeBand.metres(
      0.155,
      0.165,
      AutoMovieArchetypeBalanceBeamData.NORMS,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      75,
      95,
      "Provisional model mass. SPIETH Soft Touch lists a 96 kg shipping weight (https://www.spieth-gymnastics.com/balance-beam-soft-touch/1414210).",
      true,
    ),
  };
}
