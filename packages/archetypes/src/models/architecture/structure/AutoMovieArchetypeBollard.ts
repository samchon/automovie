import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { STREET_FIXTURE_MODELS } from "../../../internal/street-fixtures/STREET_FIXTURE_MODELS";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { createBollardArchetype } from "../../../internal/street-fixtures/createBollardArchetype";
import type { AutoMovieArchetypeStreetFixture } from "./AutoMovieArchetypeStreetFixture";

/** Declares a steel bollard on the ground. */
export namespace AutoMovieArchetypeBollard {
  /**
   * A ground-standing steel bollard with a shaft grip and a top surface.
   *
   * The installed height and selected Reliance pipe diameter supply the shaft,
   * its bar and its top support. The lowest point of the fixture stands on Y =
   * 0.
   *
   * @param params The scene identifier, model choice and supported dimension
   *   overrides.
   * @param seed Resolves unspecified values.
   * @returns The model declaration.

   */
  export function create(
    params: AutoMovieArchetypeBollard.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBollard.Affordance,
    AutoMovieArchetypeStreetFixture.Dimension
  > {
    return createBollardArchetype(params, seed);
  }

  /**
   * Reliance Foundry's R-1007 steel pipe bollards, each fixing the pipe's
   * diameter and the bollard's mass:
   *
   * - `R-1007-04`: a 4.50 in pipe, 76 lb.
   * - `R-1007-06`: a 6.625 in pipe, 133 lb.
   * - `R-1007-08`: an 8.625 in pipe, 200 lb.
   * - `R-1007-10`: a 10.750 in pipe, 284 lb.
   */
  export type Model = keyof typeof STREET_FIXTURE_MODELS.bollard;

  /**
   * The affordance ids:
   *
   * - `post`: the whole shaft from the ground to its top, a bar a hand grips in a
   *   power grip round the shaft's `diameter`. Its frame sits on the axis
   *   halfway up, with `+X` up the shaft and `+Y` along `+Z`; any turn about
   *   the shaft is the same grasp.
   * - `top`: the centre of the shaft's top at `height`, an unrotated surface
   *   frame with `+Y` up, the `diameter` across, where something rests or a
   *   person sits.
   */
  export type Affordance = "post" | "top";

  /**
   * The dimensions an author may state, in the same units. `diameter` and `mass`
   * belong to a `specimen`, since a catalogued pipe fixes both. A `height` left
   * out is that of another bollard of the same maker.
   */
  export type Fixed = "diameter" | "height" | "mass";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "diameter" | "height" | "mass";

  /** The parts whose color an author may choose: the pipe. */
  export type Colored = "shaft";

  /**
   * The numeric overrides and optional scene identifier. The model fixes the
   * pipe diameter and mass.
   */
  export interface IParams extends Partial<Record<Fixed, number>> {
    location?: IAutoMovieCompilerLocation;

    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;

    /** Colors in place of the authored ones, by part. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** The measured pipe model, drawn from the seed when omitted. */
    model?: Model;
    /**
     * `published`, when absent, is one of the catalogued pipes. `specimen` is a
     * bollard the author measured, who then states its `diameter` and `mass`.
     */
    source?: "published" | "specimen";
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    model: kindsOf<Model>(STREET_FIXTURE_MODELS.bollard),
  } as const;
}
