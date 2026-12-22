import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { createBoatArchetype } from "../../../internal/watercraft-geometry/createBoatArchetype";
import type { AutoMovieArchetypeBoat } from "./AutoMovieArchetypeBoat";

/** Public operations for Auto Movie Archetype Pulling Boat. */
export namespace AutoMovieArchetypePullingBoat {
  /**
   * Pulling boat.
   *
   * A launch hull with five fixed thwarts facing aft. The waterline origin and
   * bow along +Z define its boarding and crew frame.
   *
   * @param params The scene identity and this hull's accepted dimensions and
   *   catalogue choices.
   * @param seed Resolves omitted settings.
   * @returns The pulling boat and its authored contacts, or the independent findings.
   */
  export function create(
    params: AutoMovieArchetypePullingBoat.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePullingBoat.Affordance,
    AutoMovieArchetypePullingBoat.Dimension
  > {
    return createBoatArchetype({ ...params, kind: "launch" }, seed);
  }

  /**
   * The boats' shared dimensions. A pulling boat records its beam, depth,
   * draft, length and mass.
   */
  export type Dimension = AutoMovieArchetypeBoat.Dimension;

  /**
   * The boats' shared affordance ids, documented on
   * `AutoMovieArchetypeBoat.Affordance`. This producer builds `bow`, `stern`,
   * `floor`, `gunwale` and the five thwarts `thwart0` to `thwart4`.
   */
  export type Affordance = AutoMovieArchetypeBoat.Affordance;

  /** The model's source location, scene id and overrides of the length, beam, depth, draft and mass. */
  export type IParams = Pick<
    AutoMovieArchetypeBoat.IParams,
    "location" | "id" | "length" | "beam" | "depth" | "draft" | "mass"
  >;
}
