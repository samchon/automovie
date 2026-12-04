import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeBellFrameData } from "../internal/mounted-fixtures/AutoMovieArchetypeBellFrameData";

import { createBellFrameArchetype } from "../internal/mounted-fixtures/createBellFrameArchetype";

/**
 * Creates a deterministic bell frame fixture and exposes its construction
 * parameters.
 */
export namespace AutoMovieArchetypeBellFrame {
  /**
   * A fixed civic bell in an open timber frame on a low plinth.
   *
   * The floor origin is centred under the bell, with the open front along `+Z`.
   * The `step` contact marks the part of the plinth ahead of the front posts.
   *
   * @param params Dimensions the author fixes, and an optional scene id.
   * @param seed Seed for dimensions left free, or the band midpoints when
   *   absent.
   * @returns The scenery, including its front step contact.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeBellFrame.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype<"step", AutoMovieArchetypeBellFrame.Dimension> {
    return createBellFrameArchetype(params, seed);
  }

  /* Dimensions of {@link AutoMovieArchetypeBellFrame}. */
  /**
   * Width between outer post faces, depth between outer post faces, roof ridge
   * height and scenic mass.
   */
  export type Dimension = "width" | "depth" | "height" | "mass";

  /** Author-fixed dimensions within the scene bands and an optional model id. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Scene-unique model id, defaulting to the producer's name. */
    id?: string;
  }

  /** Model lengths are metres and mass is kilograms. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    width: "m",
    depth: "m",
    height: "m",
    mass: "kg",
  };

  /** Scene blockout bands for fictional freestanding scenery. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    width: AutoMovieArchetypeBand.of(
      "m",
      1.3,
      1.8,
      `Fictional frame width. Bell outline reference: ${AutoMovieArchetypeBellFrameData.BELL}`,
      true,
    ),
    depth: AutoMovieArchetypeBand.of(
      "m",
      1.1,
      1.5,
      "Fictional frame depth",
      true,
    ),
    height: AutoMovieArchetypeBand.of(
      "m",
      2.45,
      3.1,
      "Fictional ridge height",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      120,
      190,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  };
}
