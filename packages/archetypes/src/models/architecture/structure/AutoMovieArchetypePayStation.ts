import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createPayStationArchetype } from "../../../internal/cabinet-and-appliance/createPayStationArchetype";

/** Public operations for Auto Movie Archetype Pay Station. */
export namespace AutoMovieArchetypePayStation {
  /**
   * A parking pay station with a raised control head, a front contact and a
   * side contact.
   *
   * The measured StradaPAL cabinet, spacer and head preserve the installation's
   * dimensions. The measured contact set covers its exterior faces. The cabinet
   * rests on the floor at the origin and faces +Z.
   *
   * @param params The scene identifier and any dimensions to fix inside their
   *   bands.
   * @param seed Resolves unspecified values.
   * @returns The admitted fixture or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypePayStation.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePayStation.Affordance,
    AutoMovieArchetypePayStation.Dimension
  > {
    return createPayStationArchetype(params, seed);
  }

  /**
   * The affordance ids, each a surface at the middle of a face of the body
   * under the head, with `+Y` out of it, where a person stands at or leans on
   * the station:
   *
   * - `front`: the body's front face on `+Z`, its `width` across and its `height`
   *   tall.
   * - `side`: the body's `+X` side face, on the right of someone facing the
   *   front, its `depth` across and its `height` tall.
   */
  export type Affordance = "front" | "side";

  /** The dimensions the author may fix inside the producer's bands. */
  export type Dimension = "depth" | "height" | "mass" | "width";

  /** Source location, required mass, optional numeric overrides and optional scene identifier. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Where the production declares this model. */
    readonly location: IAutoMovieCompilerLocation;

    /** Empty pay station mass, kilograms. */
    mass: number;

    /** A unique scene identifier, defaulting to `payStation`. */
    id?: string;
  }
}
