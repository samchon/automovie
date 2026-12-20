import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import { createBugleArchetype } from "../../internal/instrument-construction/createBugleArchetype";
import type { AutoMovieArchetypeInstrument } from "./AutoMovieArchetypeInstrument";

/** Public operations for Auto Movie Archetype Bugle. */
export namespace AutoMovieArchetypeBugle {
  /**
   * A bugle with a hand grip and lip socket.
   *
   * The bugle lies on its side with the bell toward +X. The mouthpiece is the
   * socket a wind performance meets.
   *
   * @param params The source location, construction sizes and measured overrides.
   * @param seed The compiler seed for unresolved measured dimensions.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeBugle.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBugle.Affordance,
    AutoMovieArchetypeInstrument.Dimension
  > {
    return createBugleArchetype(params, seed);
  }

  /**
   * The dimensions the compiler resolves, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "bell" | "length" | "mass";

  /**
   * The affordance ids. The bugle lies flat with its two straight runs of tube
   * along `X`, the bell's run on `-Z` and the mouthpiece's run on `+Z`:
   *
   * - `grip`: the middle of the mouthpiece's run, where one hand holds the bugle
   *   in a power grip round the tube. Its `+Y` points up and its `+X` along the
   *   run; any turn about the tube is the same grasp.
   * - `mouthpiece`: the mouthpiece's rim at that run's `-X` end, a socket the
   *   player's lips meet, its `+Y` pointing back out along `-X`.
   */
  export type Affordance = "grip" | "mouthpiece";

  /** Authored sizes in metres and mass in kilograms. */
  export type IParams = Record<Dimension, number> & {
    location: IAutoMovieCompilerLocation;
    id?: string;
    tube: number;
    flare: number;
  };
}
