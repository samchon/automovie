import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { BELL_FRAME_UNITS } from "../../../internal/mounted-fixtures/BELL_FRAME_UNITS";
import { createBellFrameArchetype } from "../../../internal/mounted-fixtures/createBellFrameArchetype";

/**
 * Declares a deterministic bell frame fixture and exposes its construction
 * parameters.
 */
export namespace AutoMovieArchetypeBellFrame {
  /**
   * A fixed civic bell in an open timber frame on a low plinth.
   *
   * The floor origin is centred under the bell, with the open front along `+Z`.
   * The `step` contact marks the part of the plinth ahead of the front posts.
   *
   * @param params Source location, authored dimensions and an optional scene id.
   * @param seed Optional compiler seed.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeBellFrame.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<"step", AutoMovieArchetypeBellFrame.Dimension> {
    return createBellFrameArchetype(params, seed);
  }

  /**
   * Width between outer post faces, depth between outer post faces, roof ridge
   * height and scenic mass.
   */
  export type Dimension = "width" | "depth" | "height" | "mass";

  /** Source location, author-supplied dimensions and an optional model id. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene-unique model id, defaulting to the producer's name. */
    id?: string;
  }

  /** Model lengths are metres and mass is kilograms. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BELL_FRAME_UNITS;
}
