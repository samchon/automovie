import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import type { WornPropDrawDimension } from "../../../internal/wearable-geometry/WornPropDrawDimension";
import { createWatchArchetype } from "../../../internal/wearable-geometry/createWatchArchetype";

/** Constructs a wristwatch laid flat with an upward readable dial. */
export namespace AutoMovieArchetypeWatch {
  /**
   * Build a wristwatch resting dial up with its straight strap along Z.
   *
   * The dial's 12 o'clock lies toward model `-Z`. The `hold` pinches the case
   * sideways and `wear` is the downward socket below the strap.
   *
   * @param params Source and measured dimensions for this item.
   * @param seed Stream for remaining catalogue measurements.
   * @returns A declaration with grip and wearing sites.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWatch.Affordance,
    AutoMovieArchetypeWatch.Dimension
  > {
    return createWatchArchetype(params, seed);
  }

  /**
   * Side case `hold`, upward readable `face` and a downward wrist `wear`
   * socket.
   */
  export type Affordance = "face" | "hold" | "wear";

  /**
   * `width` is the case's width, `height` its thickness and `depth` the strap's
   * length along Z, in metres. `mass` is in kilograms.
   */
  export type Dimension = WornPropDrawDimension;

  /** Spans in metres, mass in kilograms and any grip share relative to height. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;
    id?: string;
    depth: number;
    thickness: number;
    strapWidth: number;
  }
}
