import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { FIRE_RING_BANDS } from "../../internal/outdoor-structures/FIRE_RING_BANDS";
import { FIRE_RING_COLORS } from "../../internal/outdoor-structures/FIRE_RING_COLORS";
import { FIRE_RING_UNITS } from "../../internal/outdoor-structures/FIRE_RING_UNITS";
import { createFireRingArchetype } from "../../internal/outdoor-structures/createFireRingArchetype";
import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";
import { declareFireRingPart } from "../../internal/nature-parts/declareFireRingPart";

/** A steel band that stands on the ground round a campfire. */
export namespace AutoMovieArchetypeFireRing {
  /**
   * A campground fire ring: a steel band standing on the ground round a fire.
   *
   * The published ring is one maker's; a `specimen` has its author's diameter,
   * height, wall and mass.
   *
   * @param params Source location, kind and any dimension the author fixes.
   * @param seed Draws within each free dimension's band.
   * @returns The fire ring model declaration.
   */
  export function create(
    params: AutoMovieArchetypeFireRing.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFireRing.Affordance,
    AutoMovieArchetypeFireRing.Dimension
  > {
    return createFireRingArchetype(params, seed);
  }

  /** The kinds: `campground`, a 30 in campground fire ring. */
  export type Kind = "campground";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({ campground: true });

  /**
   * Where a ring's sizes come from: `published` takes Belson's 30 in ring,
   * `specimen` the author's own and requires each.
   */
  export type Source = "published" | "specimen";

  /**
   * The affordance ids: `edge` on the top edge on `+Z`, and `fire` at the
   * ring's centre.
   */
  export type Affordance = "edge" | "fire";

  /**
   * The free dimensions, metres unless stated: `diameter` across the outside, on
   * flat plates across their outer faces, `height`, `wall`, its thickness, and
   * `mass` (kg).
   */
  export type Dimension = "diameter" | "height" | "wall" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    FIRE_RING_UNITS;

  /** The part that has a color of its own: `wall`. */
  export type Colored = "wall";

  /** The authored colors of a ring whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = FIRE_RING_COLORS;

  /**
   * Source location, kind, source and any free dimension, inside its band where
   * the source is published.
   */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** Which ring. */
    kind: Kind;

    /** Where its sizes come from; `published` when absent. */
    source?: Source;

    /**
     * The flat plates round the circle, the first of them toward `+Z`; a round
     * band when absent.
     *
     * @type uint32
     * @minimum 3
     */
    plates?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** The model's id, unique in a scene; `fireRing` when absent. */
    id?: string;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Record<Dimension, IAutoMovieModelValue>>>
  > = FIRE_RING_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** The sizes of a ring that is one part, metres. */
  export interface IPartParams {
    readonly kind?: Kind;
    readonly diameter?: PartMeasure;
    readonly height?: PartMeasure;
    readonly wall?: PartMeasure;

    /**
     * The flat plates round the circle, the first of them toward `+Z`; a round
     * band when absent.
     *
     * @type uint32
     * @minimum 3
     */
    readonly plates?: number;

    /** Kilograms. */
    readonly massKg?: PartMeasure;
    readonly material?: string;

    /** `#rrggbb`; that of {@link COLORS} when absent. */
    readonly color?: string;

    /** Surface of the wall in high detail. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /**
   * Declare a fire ring as one part that stands on its `base`.
   *
   * What has no figure is as the kind publishes it. The sites are those of the ring that
   * {@link create} makes.
   *
   * @param params The kind, the plates and the sizes.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareFireRingPart(params);
  }
}
