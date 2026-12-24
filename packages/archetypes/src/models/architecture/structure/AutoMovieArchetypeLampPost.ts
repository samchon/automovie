import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createLampPostArchetype } from "../../../internal/street-fixtures/createLampPostArchetype";
import type { AutoMovieArchetypeStreetFixture } from "./AutoMovieArchetypeStreetFixture";

/** Public operations for Auto Movie Archetype Lamp Post. */
export namespace AutoMovieArchetypeLampPost {
  /**
   * A lamp post with a ground base, upright grip and post-top luminaire.
   *
   * The mounting height and base and luminaire dimensions locate the grip on
   * the shaft. The lowest point of the fixture stands on Y = 0.
   *
   * The shaft tapers from its butt to its top.
   *
   * @param params The scene identifier and the author's measures.
   * @param seed Resolves unspecified values.
   * @returns The model declaration.

   */
  export function create(
    params: AutoMovieArchetypeLampPost.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLampPost.Affordance,
    AutoMovieArchetypeStreetFixture.Dimension
  > {
    return createLampPostArchetype(params, seed);
  }

  /**
   * The affordance ids:
   *
   * - `post`: the shaft from the top of its base (`baseHeight`) to the luminaire
   *   (`height`), a bar a hand grips in a power grip round the shaft's
   *   `diameter`, or a person leans on. Its frame sits on the axis halfway up that
   *   run, with `+X` up the shaft and `+Y` along `+Z`; any turn about the shaft
   *   is the same grasp.
   * - `light`: the middle of the luminaire, where a production lights its lamp.
   */
  export type Affordance = "post" | "light";

  /** The parts whose color an author may choose: the base with its shaft and the luminaire. */
  export type Colored = "post" | "luminaire";

  /**
   * The dimensions, as `AutoMovieArchetypeStreetFixture.Dimension` explains
   * them. Those an author leaves out are one maker's pole and another's
   * luminaire, which nobody states to be sold together.
   */
  export type Dimension =
    | "base"
    | "baseHeight"
    | "diameter"
    | "head"
    | "headHeight"
    | "height"
    | "mass"
    | "top";

  /** The numeric overrides and optional scene identifier. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;
    mass: number;
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;

    /** Colors in place of the authored ones, by part. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }
}
