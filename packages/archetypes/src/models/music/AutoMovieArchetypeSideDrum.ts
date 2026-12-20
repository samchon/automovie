import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import { createSideDrumArchetype } from "../../internal/instrument-construction/createSideDrumArchetype";
import type { AutoMovieArchetypeInstrument } from "./AutoMovieArchetypeInstrument";

/** Public operations for Auto Movie Archetype Side Drum. */
export namespace AutoMovieArchetypeSideDrum {
  /**
   * A side drum with separate batter-head and carrier contacts.
   *
   * The drum stands on its bottom head. The head surface accepts a stick
   * contact and sling marks the carrier hook.
   *
   * @param params The source location, construction sizes and measured overrides.
   * @param seed The compiler seed for unresolved measured dimensions.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeSideDrum.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSideDrum.Affordance,
    AutoMovieArchetypeInstrument.Dimension
  > {
    return createSideDrumArchetype(params, seed);
  }

  /**
   * The dimensions the compiler resolves, in metres unless the draw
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

  /** Authored sizes in metres and mass in kilograms. */
  export type IParams = Partial<Record<Dimension, number>> & {
    location: IAutoMovieCompilerLocation;
    id?: string;
  };
}
