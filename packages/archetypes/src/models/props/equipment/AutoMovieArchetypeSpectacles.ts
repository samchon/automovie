import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import type { WornPropDrawDimension } from "../../../internal/wearable-geometry/WornPropDrawDimension";
import { createSpectaclesArchetype } from "../../../internal/wearable-geometry/createSpectaclesArchetype";

/** Constructs spectacles with a front bridge pinch and rear nose socket. */
export namespace AutoMovieArchetypeSpectacles {
  /**
   * Build spectacles with the front at Z zero and temples extending toward
   * `-Z`.
   *
   * The `hold` faces `+Z` from the bridge. The `wear` socket faces `-Z` from
   * the back of the front at nose height.
   *
   * @param params Source and measured dimensions for this item.
   * @param seed Stream for remaining catalogue measurements.
   * @returns A declaration with grip and wearing sites.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSpectacles.Affordance,
    AutoMovieArchetypeSpectacles.Dimension
  > {
    return createSpectaclesArchetype(params, seed);
  }

  /** Forward bridge `hold` and rearward nose `wear` socket. */
  export type Affordance = "hold" | "wear";

  /** Front width and height and temple depth in metres. Mass is in kilograms. */
  export type Dimension = WornPropDrawDimension;

  /** Spans in metres, mass in kilograms and any grip share relative to height. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;
    id?: string;
    width: number;
    thickness: number;
    mass: number;
  }
}
