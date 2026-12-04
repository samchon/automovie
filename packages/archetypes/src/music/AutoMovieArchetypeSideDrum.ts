import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type AutoMovieArchetypeInstrument } from "./AutoMovieArchetypeInstrument";
import { InstrumentBuild } from "../internal/instrument-construction/InstrumentBuild";
import { MarchingConstruction } from "../internal/percussion-geometry/MarchingConstruction";

/** Public operations for Auto Movie Archetype Side Drum. */
export namespace AutoMovieArchetypeSideDrum {
  /**
   * A side drum with separate batter-head and carrier contacts.
   *
   * The drum stands on its bottom head. The head surface accepts a stick
   * contact and sling marks the carrier hook.
   *
   * @param params The optional identifier and dimensions fixed within their
   *   recorded bands.
   * @param seed The seed for free dimensions. The band midpoints apply without
   *   a seed.
   * @returns The model with its named contacts in its local frame.
   * @throws {AutoMovieArchetypeRefusal} When a supplied dimension or choice
   *   cannot be realized.
   */
  export function create(
    params: AutoMovieArchetypeSideDrum.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeSideDrum.Affordance,
    AutoMovieArchetypeSideDrum.Dimension
  > {
    return InstrumentBuild.create<AutoMovieArchetypeSideDrum.Affordance>(
      "sideDrum",
      "side drum",
      params,
      seed,
      MarchingConstruction.sideDrum,
    );
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "depth" | "diameter" | "mass";

  /**
   * The affordance ids, each an unrotated frame with `+Y` up:
   *
   * - `head`: the batter head's centre on top of the shell, the surface the
   *   sticks strike; it spans the drum's `diameter` along `X` and `Z`.
   * - `sling`: a hook on the shell's `+X` side at its top edge, where a sling or
   *   a carrier holds the drum.
   */
  export type Affordance = "head" | "sling";

  /** The identifier and dimension overrides for this instrument. */
  export type IParams = Pick<
    AutoMovieArchetypeInstrument.IParams,
    "id" | "diameter" | "depth" | "mass"
  >;
}
