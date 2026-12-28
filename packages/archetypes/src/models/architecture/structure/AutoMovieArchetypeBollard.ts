import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelOption,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareBollardPart } from "../../../internal/architecture-parts/declareBollardPart";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import { STREET_FIXTURE_BANDS } from "../../../internal/street-fixtures/STREET_FIXTURE_BANDS";
import { STREET_FIXTURE_MODELS } from "../../../internal/street-fixtures/STREET_FIXTURE_MODELS";
import { STREET_FIXTURE_UNITS } from "../../../internal/street-fixtures/STREET_FIXTURE_UNITS";
import type { StreetFixtureDimension } from "../../../internal/street-fixtures/StreetFixtureDimension";
import { createBollardArchetype } from "../../../internal/street-fixtures/createBollardArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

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
    StreetFixtureDimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createBollardArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.bollard,
    );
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

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    STREET_FIXTURE_UNITS;

  /** The read pipe bollards with the figures each fixes. */
  export const MODELS: Readonly<
    Record<Model, IAutoMovieModelOption<StreetFixtureDimension>>
  > = STREET_FIXTURE_MODELS.bollard;

  /** The published figures of a pipe bollard. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> =
    STREET_FIXTURE_BANDS.bollard;

  /** The parts whose color an author may choose: the pipe. */
  export type Colored = "shaft";

  /**
   * The numeric overrides and optional scene identifier. The model fixes the
   * pipe diameter and mass.
   */
  export interface IParams
    extends AutoMovieArchetypeDetail.IOptions, Partial<Record<Fixed, number>> {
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

  /** Parameters for declaring a steel bollard as a reusable part. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Measured Reliance pipe model; defaults to the middle model when omitted. */
    readonly model?: Model;

    /** `"published"` (default) uses a catalogued pipe; `"specimen"` takes authored measures. */
    readonly source?: "published" | "specimen";

    /** Colors in place of the authored ones, by part. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a steel bollard as a reusable part exposing `post` and `top` sites.
   * Supports `detail: "low"` (plain pipe) and `detail: "high"` (capped post) on its use.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBollardPart(params);
  }
}
