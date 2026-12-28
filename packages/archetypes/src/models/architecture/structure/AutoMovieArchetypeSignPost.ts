import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelOption,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareSignPostPart } from "../../../internal/architecture-parts/declareSignPostPart";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import { STREET_FIXTURE_BANDS } from "../../../internal/street-fixtures/STREET_FIXTURE_BANDS";
import { STREET_FIXTURE_MODELS } from "../../../internal/street-fixtures/STREET_FIXTURE_MODELS";
import { STREET_FIXTURE_UNITS } from "../../../internal/street-fixtures/STREET_FIXTURE_UNITS";
import type { StreetFixtureDimension } from "../../../internal/street-fixtures/StreetFixtureDimension";
import { createSignPostArchetype } from "../../../internal/street-fixtures/createSignPostArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares an upright post with a sign on it. */
export namespace AutoMovieArchetypeSignPost {
  /**
   * An upright square post carrying a sign blank above its grip span, a STOP sign's
   * where its author gives no other outline.
   *
   * The sign faces +Z, and its measured lower edge bounds the upright post
   * contact. The lowest point of the fixture stands on Y = 0. Without an
   * `outline` the blank is the R1-1 regular octagon, its across-flats size the
   * model's. `face` is a surface on the blank's front, read with model `+Y` up,
   * as wide and as high as the blank and with its outline, so graphics are
   * clipped at the blank's edge. The legend is not drawn here; a production letters it on `face` with
   * its own font.
   *
   * @param params The scene identifier, model choice and supported dimension
   *   overrides.
   * @param seed Resolves unspecified values.
   * @returns The model declaration.

   */
  export function create(
    params: AutoMovieArchetypeSignPost.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSignPost.Affordance,
    StreetFixtureDimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createSignPostArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.signPost,
    );
  }

  /**
   * The MUTCD's STOP sign sizes by road class (2009 MUTCD Table 2B-1), each
   * fixing the octagon's across-flats size (`head`):
   *
   * - `STOP 30 in`: the 30 in sign.
   * - `STOP 36 in`: the 36 in sign.
   */
  export type Model = keyof typeof STREET_FIXTURE_MODELS.signPost;

  /**
   * The affordance ids:
   *
   * - `post`: the square post from the ground to the sign's lower edge
   *   (`height`), a bar a hand grips in a power grip across the post's side
   *   (`diameter`). Its frame sits on the axis halfway up, with `+X` up the
   *   post and `+Y` along `+Z`; its flat faces make the grasp repeat after half
   *   a turn.
   * - `face`: the sign blank's front at its centre, a surface whose `+Y` points
   *   out along `+Z`, read with local `+X` to the reader's right and local `-Z`
   *   up. It has the size and the outline of the blank.
   */
  export type Affordance = "post" | "face";

  /** The parts whose color an author may choose: the post and the blank. */
  export type Colored = "post" | "sign";

  /**
   * The corners of a blank round its middle, right and up as a reader sees it, in
   * shares of `head` and in one order round it, at least three. A triangle, a
   * circle's polygon, a shield or an arrow are all written so.
   */
  export type Outline = readonly Readonly<Record<"x" | "y", number>>[];

  /**
   * The dimensions an author may state, in the same units. `head` belongs to a
   * `specimen`, since a road class fixes it. A `height` left out is the least
   * the MUTCD allows beside a walk, and a `diameter` left out one maker's post.
   */
  export type Fixed = "height" | "diameter" | "head" | "mass";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "blankThickness" | "diameter" | "head" | "height" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    STREET_FIXTURE_UNITS;

  /** The read STOP sign sizes with the figures each fixes. */
  export const MODELS: Readonly<
    Record<Model, IAutoMovieModelOption<StreetFixtureDimension>>
  > = STREET_FIXTURE_MODELS.signPost;

  /** The published figures of a sign post. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> =
    STREET_FIXTURE_BANDS.signPost;

  /**
   * The numeric overrides and optional scene identifier. The model fixes the
   * size of the sign blank.
   */
  export interface IParams
    extends AutoMovieArchetypeDetail.IOptions, Partial<Record<Fixed, number>> {
    location?: IAutoMovieCompilerLocation;
    mass: number;
    /** The sign blank's thickness, in metres. */
    blankThickness: number;
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;

    /** The shape of the blank; the octagon of a STOP sign when absent. */
    outline?: Outline;

    /** Colors in place of the authored ones, by part. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** The STOP road class, drawn from the seed when omitted. */
    model?: Model;
    /**
     * `published`, when absent, is one of the road classes. `specimen` is a
     * blank the author measured, who then states its `head`.
     */
    source?: "published" | "specimen";
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    model: kindsOf<Model>(STREET_FIXTURE_MODELS.signPost),
  } as const;

  /** Reference sign blank thickness and mass in metres and kilograms. */
  export const REFERENCE = { blankThickness: 0.003, mass: 12 } as const;

  /** Parameters for declaring a sign post as a reusable part. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** MUTCD STOP sign class; defaults to the middle class when omitted. */
    readonly model?: Model;

    /** `"published"` (default) uses a road class; `"specimen"` takes authored measures. */
    readonly source?: "published" | "specimen";

    /** Custom sign blank outline in shares of `head`; omitted uses the STOP octagon. */
    readonly outline?: Outline;

    /** Colors in place of the authored ones, by part. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare an upright sign post as a reusable part exposing `post` and `face` sites.
   * Supports `detail: "low"` and `detail: "high"` (tubular post and bevelled sign plate) on its use.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSignPostPart(params);
  }
}
