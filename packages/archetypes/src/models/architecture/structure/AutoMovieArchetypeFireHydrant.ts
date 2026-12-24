import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createFireHydrantArchetype } from "../../../internal/street-fixtures/createFireHydrantArchetype";
import type { AutoMovieArchetypeStreetFixture } from "./AutoMovieArchetypeStreetFixture";

/** Public operations for Auto Movie Archetype Fire Hydrant. */
export namespace AutoMovieArchetypeFireHydrant {
  /**
   * A ground-standing hydrant with one pumper and two hose socket frames, plus
   * its operating nut.
   *
   * The pumper points toward +Z and the hose sockets toward each side. All
   * three sockets sit on their corresponding nozzle faces. The lowest point of
   * the fixture stands on Y = 0.
   *
   * @param params The scene identifier and the author's measures.
   * @param seed Resolves unspecified values.
   * @returns The model declaration.

   */
  export function create(
    params: AutoMovieArchetypeFireHydrant.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFireHydrant.Affordance,
    AutoMovieArchetypeStreetFixture.Dimension
  > {
    return createFireHydrantArchetype(params, seed);
  }

  /**
   * The affordance ids. The outlets stand at the nozzles' height
   * (`nozzleHeight`), and each outlet is a socket a hose couples onto, its `+Y`
   * pointing out of the opening:
   *
   * - `pumper`: the large pumper outlet's mouth on `+Z`, `pumperReach` out from
   *   the barrel's axis.
   * - `hoseLeft`, `hoseRight`: the two hose outlets' mouths on `+X` and `-X`,
   *   `hoseReach` out from the axis.
   * - `nut`: the operating nut's top at `height`, an unrotated knob frame with
   *   `+Y` up that a hydrant wrench turns, the nut with it, to open the valve.
   */
  export type Affordance = "hoseLeft" | "hoseRight" | "nut" | "pumper";

  /**
   * The dimensions, as `AutoMovieArchetypeStreetFixture.Dimension` explains
   * them. The heights and reaches an author leaves out are those of one maker's
   * drawing, and the bores and the nut's width those of another's. A nut whose
   * height is absent is as high as it is wide, and one whose turn is absent has
   * no stated stop.
   */
  export type Dimension =
    | "diameter"
    | "height"
    | "hoseBore"
    | "hoseReach"
    | "mass"
    | "nozzleHeight"
    | "nut"
    | "nutHeight"
    | "nutTurn"
    | "pumperBore"
    | "pumperReach";

  /** The numeric overrides and optional scene identifier. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;
    mass: number;
    diameter: number;
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;
  }
}
