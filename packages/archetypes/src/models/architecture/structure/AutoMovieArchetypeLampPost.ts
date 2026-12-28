import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareLampPostPart } from "../../../internal/architecture-parts/declareLampPostPart";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import { STREET_FIXTURE_BANDS } from "../../../internal/street-fixtures/STREET_FIXTURE_BANDS";
import { STREET_FIXTURE_UNITS } from "../../../internal/street-fixtures/STREET_FIXTURE_UNITS";
import type { StreetFixtureDimension } from "../../../internal/street-fixtures/StreetFixtureDimension";
import { createLampPostArchetype } from "../../../internal/street-fixtures/createLampPostArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a lamp post with a luminaire on its top. */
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
    StreetFixtureDimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createLampPostArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.lampPost,
    );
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
   * The dimensions, metres and kilograms. Those an author leaves out are one
   * maker's pole and another's luminaire, which nobody states to be sold
   * together.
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

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    STREET_FIXTURE_UNITS;

  /** The published figures of a lamp post. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> =
    STREET_FIXTURE_BANDS.lampPost;

  /** The numeric overrides and optional scene identifier. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;
    mass: number;
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;

    /** Colors in place of the authored ones, by part. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Reference mass in kilograms. */
  export const REFERENCE = { mass: 32 } as const;

  /** Parameters for declaring a lamp post as a reusable part. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Colors in place of the authored ones, by part. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a lamp post as a reusable part exposing `post` and `light` sites.
   * Supports `detail: "low"` and `detail: "high"` (moulded column base and lantern luminaire) on its use.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareLampPostPart(params);
  }
}
