import type {
  AutoMovieModelMaterial,
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { ROCK_BANDS } from "../../internal/rock-geometry/ROCK_BANDS";
import { ROCK_COLOR } from "../../internal/rock-geometry/ROCK_COLOR";
import { ROCK_UNITS } from "../../internal/rock-geometry/ROCK_UNITS";
import { createRockArchetype } from "../../internal/rock-geometry/createRockArchetype";
import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";
import { declareRockPart } from "../../internal/nature-parts/declareRockPart";

/** A cobble that one hand holds, or a boulder to sit on and hide behind. */
export namespace AutoMovieArchetypeRock {
  /**
   * The kinds, by the Udden-Wentworth size classes:
   *
   * - `cobble`: a cobble, small enough to close one hand round.
   * - `boulder`: a boulder, sat or stood on and leaned behind.
   */
  export type Kind = "cobble" | "boulder";

  /** The drawn forms: a seeded irregular convex stone, or the earlier ball. */
  export type Form = "ball" | "irregular";

  /**
   * The affordance ids, on a stone of either kind:
   *
   * - `grip`: closed round from `-X`, its `aperture` telling whether a hand can.
   * - `top`: the highest point, facing up.
   * - `side`: the `+Z` face at mid-height, facing out.
   */
  export type Affordance = "grip" | "top" | "side";

  /**
   * The free dimensions:
   *
   * - `diameter`: across, metres.
   * - `gravity`: specific gravity, its density over water's.
   */
  export type Dimension = "diameter" | "gravity";

  /**
   * Where the stone's dimensions come from: `published` draws a granite stone of
   * the kind's size class, `specimen` takes the author's, such as a taller
   * boulder or a lighter pumice, and requires both.
   */
  export type Source = "published" | "specimen";

  /** The color of a stone that names none, `#rrggbb`. */
  export const COLOR: string = ROCK_COLOR;

  /**
   * The parameters: the kind, the source, and any free dimension, inside its band
   * where the source is published. An irregular stone has an independent
   * sixteen-digit hexadecimal outline seed.
   */
  export type IParams = AutoMovieArchetypeDetail.IOptions & Partial<Record<Dimension, number>> & {
    location?: IAutoMovieCompilerLocation;
    kind: Kind;
    id?: string;

    /** Where its dimensions come from; `published` when absent. */
    source?: Source;

    /** The stone's color, `#rrggbb`; {@link COLOR} when absent. */
    color?: string;
    ground?: AutoMovieModelMaterial;
  } & ({ form: "ball" } | IIrregular);

  /** What only an irregular stone states. */
  export interface IIrregular {
    form: "irregular";

    /** Sixteen hexadecimal digits that draw the outline. */
    outline: string;

    /**
     * From its base to its top, metres, for a slab or a standing stone; as the
     * drawn outline gives it when absent.
     */
    height?: number;

    /**
     * Along Z, metres, beside the diameter along X; as the drawn outline gives it
     * when absent.
     */
    breadth?: number;

    /**
     * How many corners are drawn, 4 or more: few make a splinter, many a worn
     * pebble. Eleven when absent.
     */
    corners?: number;
  }

  /**
   * A loose stone: a cobble a hand picks up, or a boulder a person sits on,
   * hides behind or climbs.
   *
   * An `irregular` stone is one seeded convex stone resting on a flat base at the
   * origin, as wide along X as the drawn diameter. Without a `breadth` that is its
   * largest horizontal extent. `form:
   * "ball"` draws a ball of the drawn diameter resting on its lowest point at the
   * origin. Its mass is its volume at the drawn specific
   * gravity, so a bigger stone is heavier by the cube of its size. Its `grip`
   * closes a hand round it from `-X` at its centroid, with an aperture of its
   * `breadth`, or of its diameter without one. Its `top` is its highest point,
   * facing up, where a person sits or stands, and its `side` is where a `+Z` ray
   * at half height leaves it, facing out, where one leans or crouches behind it. Its
   * resting material is stone. Naming a support requests a measured pair. A
   * concrete support has no applicable static and kinetic pair for loose rocks.
   *
   * @param params The kind, the form and any dimension the author fixes.
   * @param seed Required if diameter or specific gravity is not fixed.
   * @returns A stone declaration with a separate material and outline.
   */
  export function create(
    params: AutoMovieArchetypeRock.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRock.Affordance,
    AutoMovieArchetypeRock.Dimension
  > {
    return createRockArchetype(params, seed);
  }

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    cobble: true,
    boulder: true,
  });

  /** Every form, for a caller that reads one at run time. */
  export const FORMS: readonly Form[] = ["ball", "irregular"];

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = ROCK_UNITS;

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Record<Dimension, IAutoMovieModelBand>>>
  > = ROCK_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Reference form and outline for the irregular stone. */
  export const REFERENCE = {
    form: "irregular",
    outline: "0000000000000001",
  } as const;

  /** The sizes of a stone that is one part, metres. */
  export interface IPartParams {
    /** `cobble` when absent. */
    readonly kind?: Kind;

    /** `irregular` when absent. */
    readonly form?: Form;

    /** Sixteen hexadecimal digits that draw a seeded irregular convex stone; when absent, uses a slab or 8-sided stone. */
    readonly outline?: string;

    /** How many corners a seeded irregular stone has, 4 or more; eleven when absent. */
    readonly corners?: number;
    readonly diameter?: PartMeasure;

    /** From its base to its top; 0.7 of the diameter when absent. A ball has none. */
    readonly height?: PartMeasure;

    /** Along `Z`, which makes the stone a slab. A ball has none. */
    readonly breadth?: PartMeasure;

    /** Kilograms per cubic metre; the middle of the gravity band when absent. */
    readonly densityKgPerM3?: PartMeasure;
    readonly material?: string;

    /** `#rrggbb`; {@link COLOR} when absent. */
    readonly color?: string;

    /** Surface in high detail. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /**
   * Declare a stone as one part that stands on its `base`.
   *
   * A size without a figure is the middle of its band. The stone is a ball, a slab with a
   * `breadth`, or a round one of eight flat sides that widens to its middle. Its volume at its
   * density gives its mass. {@link create} draws a seeded outline instead.
   *
   * @param params The kind, the form and the sizes.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareRockPart(params);
  }
}
