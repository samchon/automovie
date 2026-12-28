import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import{ kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { DISCUS_BANDS } from "../../../internal/sport-implements/DISCUS_BANDS";
import { DISCUS_REFERENCE } from "../../../internal/sport-implements/DISCUS_REFERENCE";
import { DISCUS_UNITS } from "../../../internal/sport-implements/DISCUS_UNITS";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { SPORT_DRAWINGS } from "../../../internal/sport-implements/SPORT_DRAWINGS";
import { createDiscusArchetype } from "../../../internal/sport-implements/createDiscusArchetype";
import { declareDiscusPart } from "../../../internal/sport-parts/declareDiscusPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a discus for competition. */
export namespace AutoMovieArchetypeDiscus {
  /**
   * The categories:
   *
   * - `men`: the men's discus, 219 to 221 mm across and 2 kg.
   * - `women`: the women's discus, 180 to 182 mm across and 1 kg.
   */
  export type Kind = "men" | "women";

  /**
   * The affordance ids:
   *
   * - `grip`: the disc held flat from above, its thickness the aperture.
   * - `edge`: the top of the rim toward `+Z`, where the fingertips hook.
   */
  export type Affordance = "grip" | "edge";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `diameter`: across the rim.
   * - `thickness`: at the centre.
   * - `flat`: across the level middle, from which the sides taper.
   * - `rim`: the metal rim's thickness.
   * - a {@link Shape}.
   */
  export type Dimension = Shape | "diameter" | "thickness" | "flat" | "rim";

  /**
   * The figures that are the reference's unless the author states them:
   *
   * - `mass`: kilograms; the reference is the least that the rule admits.
   * - `hook`: how much of the rim the fingertips take, metres.
   * - `rimDensity`: how much denser the rim is than the body, a ratio.
   */
  export type Shape = "mass" | "hook" | "rimDensity";

  /** What such a figure is, by category, where the author states none. */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Record<Shape, number>>>
  > = DISCUS_REFERENCE;

  /**
   * The parts that have a color of their own:
   *
   * - `disc`: the body.
   * - `rim`: the edge round it.
   */
  export type Colored = "disc" | "rim";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.discus;

  /**
   * The parameters: the category, and any free dimension the author states, inside
   * the rule's range or not.
   */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    /** Whose rules it keeps; its author's own where absent, who then states its sizes. */
    kind?: Kind;

    /** The model's id, unique in a scene; `discus` when absent. */
    id?: string;
  }

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = DISCUS_UNITS;

  /** The band of each free dimension, by category. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = DISCUS_BANDS;

  /**
   * A competition discus, the men's or the women's.
   *
   * It lies on the level middle of its side, its centre over the origin. `grip` is the
   * disc as the throwing hand holds it, laid flat on its top with the fingertips
   * over the rim, its thickness the aperture; `edge` is the top of the rim the
   * fingertips hook, toward `+Z`.
   *
   * Use `detail: "high"` for the plates let into both sides and the step at the metal rim.
   *
   * @param params The category and any dimension the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeDiscus.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeDiscus.Affordance,
    AutoMovieArchetypeDiscus.Dimension
  > {
    const { detail, ...discus } = params;
    return dressModel(
      createDiscusArchetype(discus, seed),
      detail,
      [],
      () => SPORT_DRAWINGS.discus,
    );
  }

  /** A discus that is one part, its sizes in metres. */
  export interface IPartParams
    extends Readonly<
      Partial<
        Record<"diameter" | "thickness" | "flat" | "rim" | "hook", PartMeasure>
      >
    > {
    /** Whose rules it keeps; `men` when absent. */
    readonly kind?: Kind;

    /** The whole discus, kilograms, of which the steel rim takes its own weight. */
    readonly massKg?: PartMeasure;

    /** What the body is made of. */
    readonly material?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Surface of the body in high detail. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /**
   * Declare a discus as one part that lies flat on its `base`.
   *
   * `grip` is the disc held flat from above and `edge` the top of the rim toward `+Z`, where
   * the fingertips hook.
   *
   * @param params The category and the sizes; each is the middle of its rule when absent, and
   *   the mass the least that the rule admits.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareDiscusPart(params);
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      men: true,
      women: true,
    }),
  } as const;
}
