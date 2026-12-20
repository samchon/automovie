import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import type { WornPropDrawDimension } from "../../../internal/wearable-geometry/WornPropDrawDimension";
import { createHatArchetype } from "../../../internal/wearable-geometry/createHatArchetype";

/** Constructs a circular-brim hat with a crown socket. */
export namespace AutoMovieArchetypeHat {
  /**
   * Build a hat standing on a circular brim with its crown toward `+Y`.
   *
   * The `hold` pinches the brim near its right edge at `-X`. The `wear` socket
   * faces down from the inner crown.
   *
   * @param params Source and measured dimensions for this item.
   * @param seed Stream for remaining catalogue measurements.
   * @returns A declaration with grip and wearing sites.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHat.Affordance,
    AutoMovieArchetypeHat.Dimension
  > {
    return createHatArchetype(params, seed);
  }

  /** Right-side brim `hold` and downward crown `wear` socket. */
  export type Affordance = "hold" | "wear";

  /**
   * Brim diameter as width, crown diameter as depth and height in metres. Mass
   * is in kilograms.
   */
  export type Dimension = WornPropDrawDimension;

  /** Spans in metres, mass in kilograms and any grip share relative to height. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;
    id?: string;
    width: number;
    height: number;
    depth: number;
    thickness: number;
    mass: number;
  }
}
