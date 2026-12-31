import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareBarPart } from "../../../internal/architecture-parts/declareBarPart";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import { BAR_BANDS } from "../../../internal/mounted-fixtures/BAR_BANDS";
import { BAR_FORMS } from "../../../internal/mounted-fixtures/BAR_FORMS";
import { BAR_REFERENCE } from "../../../internal/mounted-fixtures/BAR_REFERENCE";
import { BAR_UNITS } from "../../../internal/mounted-fixtures/BAR_UNITS";
import { BAR_WALLS } from "../../../internal/mounted-fixtures/BAR_WALLS";
import { createBarArchetype } from "../../../internal/mounted-fixtures/createBarArchetype";
import * as autoMovieArchetypeBar from "../../../primitives/shapes/AutoMovieArchetypeBar";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a level bar that a person holds or hangs from. */
export namespace AutoMovieArchetypeBar {
  /**
   * A horizontal bar a person holds or hangs from: a high bar on two posts, a
   * grab bar on a wall, or a level rail on posts.
   *
   * The bar runs along `+X`, centred above the origin on the floor, and is
   * gripped from above. A grab bar stands off a wall behind it by `gap`; the
   * wall is not part of the model. Sizes come from the published rules or, for a
   * `specimen`, from the author, such as a bar in a doorway or a play yard.
   *
   * @param params The kind, a grab bar's wall and any dimension the author
   *   fixes.
   * @param seed The seed that draws a grab bar's wall when it is not given and
   *   every dimension left free inside its band. Without a seed, a model or
   *   dimension left free is reported.
   * @returns The admitted model or independent authored input findings.

   */
  export function create(
    params: AutoMovieArchetypeBar.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBar.Affordance,
    AutoMovieArchetypeBar.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createBarArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.bar,
    );
  }

  /**
   * The kinds of bar:
   *
   * - `high`: a gymnastics high bar on two posts.
   * - `grab`: a grab bar standing off a wall behind it.
   * - `rail`: a level handrail on posts.
   */
  export type Kind = "high" | "grab" | "rail";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    high: true,
    grab: true,
    rail: true,
  });

  /** What a bar is by its traits. */
  export interface IForm {
    /** What it is called, which is the model's name. */
    readonly name: string;

    /**
     * What holds its two ends: `posts` from the floor, which have a `post`
     * diameter, or the `wall` behind it, from which it stands off by `gap`.
     */
    readonly held: "posts" | "wall";
  }

  /** The traits of each kind, for an author who changes one of them. */
  export const FORMS: Readonly<Record<Kind, Readonly<IForm>>> = BAR_FORMS;

  /** The parts that have a color of their own: the bar and what holds it. */
  export type Colored = "bar" | "support";

  /**
   * What holds a bar where its author states none, metres: a grab bar's `gap` to
   * its wall, the 1-1/2 in (38 mm) of 2010 ADA Standards 609.3, and the authored
   * diameter of a `post`.
   */
  export const REFERENCE = {
    ...BAR_REFERENCE,
    high: { post: BAR_REFERENCE.post, mass: 60 },
    grab: { gap: BAR_REFERENCE.gap, mass: 2.5 },
    rail: { post: BAR_REFERENCE.post, length: 2, mass: 15 },
  } as const;

  /**
   * The affordance id: `bar`, the whole bar, gripped from above at any site
   * along it.
   */
  export type Affordance = "bar";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the top of the bar above the floor.
   * - `diameter`: the bar's round section.
   * - `length`: along `+X`, from one support's axis to the other's.
   * - `post`: the diameter of a high bar's or a rail's posts; `REFERENCE`'s when
   *   absent.
   * - `gap`: from a grab bar's back to its wall; `REFERENCE`'s when absent.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "height"
    | "diameter"
    | "length"
    | "post"
    | "gap"
    | "mass";

  /**
   * Where a bar's height, thickness and length come from: `published` draws them
   * from the kind's rules, `specimen` takes the author's own and requires each.
   */
  export type Source = "published" | "specimen";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = BAR_UNITS;

  /** The walls a grab bar is on: the rear wall and the side wall. */
  export type Wall = "rear" | "side";

  /**
   * Each kind's walls with the least length each takes, metres:
   * 2010 ADA Standards 604.5, the rear wall bar "at least 36 in (915
   * mm)" and the side wall bar "at least 42 in (1065 mm)" long; the other bars
   * have none.
   */
  export const WALLS: Readonly<
    Partial<
      Record<
        Kind,
        Readonly<Record<Wall, Readonly<Partial<Record<Dimension, number>>>>>
      >
    >
  > = BAR_WALLS;

  /** The parameters: a named bar, or one of the author's own traits. */
  export type IParams = IKindParams | IFormedParams;

  /** A bar of the author's own traits, who states each of its sizes. */
  export interface IFormedParams extends ISharedParams {
    /** Its traits. */
    form: IForm;

    /** Traits stand in place of a kind. */
    kind?: never;

    /** No rule gives the sizes of a bar of the author's own. */
    source?: never;

    /** The published walls are those of a grab bar. */
    wall?: never;
  }

  /**
   * A named bar: the kind, the source and any free dimension, inside its band
   * where the source is published.
   */
  export interface IKindParams extends ISharedParams {
    /** Which bar. */
    kind: Kind;

    /** A named bar has the traits of its kind. */
    form?: never;

    /** Where its sizes come from; `published` when absent. */
    source?: Source;

    /**
     * The wall a published grab bar is on, whose least length it takes; drawn
     * from the seed when absent. A specimen and the other bars have none.
     */
    wall?: Wall;
  }

  /** What every bar states. */
  interface ISharedParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; its kind or its name when absent. */
    id?: string;

    /** Colors in place of the authored ones, by part. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = BAR_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Parameters for declaring a horizontal bar as a reusable part. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Bar kind (`"high"`, `"grab"`, or `"rail"`). Defaults to `"high"` when `form` is absent. */
    readonly kind?: Kind;

    /** Custom traits in place of a named `kind`. */
    readonly form?: IForm;

    /** `"published"` (default) draws from bands; `"specimen"` takes authored dimensions. */
    readonly source?: Source;

    /** Grab bar wall (`"rear"` or `"side"`). Defaults to `"rear"`. */
    readonly wall?: Wall;

    /** Colors in place of the authored ones, by part. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a horizontal bar as a reusable part exposing the `bar` grip site.
   * Supports `detail: "low"` and `detail: "high"` (turned pull bar and rose supports) on its use.
   */
  export function part(params: IPartParams = { kind: "high" }): IAutoMoviePartAssembly {
    return declareBarPart(params);
  }

  /** A held stretch of a primitive bar, metres. */
  export type IGrip = autoMovieArchetypeBar.AutoMovieArchetypeBar.IGrip;

  /** A radius at each end of a primitive bar, metres. */
  export type IRadii = autoMovieArchetypeBar.AutoMovieArchetypeBar.IRadii;

  /** Inputs of a primitive straight bar along `+Y`. */
  export type IStraightInput = autoMovieArchetypeBar.AutoMovieArchetypeBar.IStraightInput;

  /** Common ends of a primitive bar between two places. */
  export type IBetweenBase = autoMovieArchetypeBar.AutoMovieArchetypeBar.IBetweenBase;

  /** A solid primitive bar of one radius, with flat or round ends. */
  export type IBetweenSolid = autoMovieArchetypeBar.AutoMovieArchetypeBar.IBetweenSolid;

  /** A walled primitive bar with one radius or a radius at each end. */
  export type IBetweenWall = autoMovieArchetypeBar.AutoMovieArchetypeBar.IBetweenWall;

  /** Inputs of a primitive bar between two places. */
  export type IBetweenInput = autoMovieArchetypeBar.AutoMovieArchetypeBar.IBetweenInput;

  /** Flat rectangular section of a bent primitive bar, metres. */
  export type ISection = autoMovieArchetypeBar.AutoMovieArchetypeBar.ISection;

  /** Common points of a bent primitive bar in its frame. */
  export type IBentBase = autoMovieArchetypeBar.AutoMovieArchetypeBar.IBentBase;

  /** A round bent primitive bar, optionally bored along its length. */
  export type IBentRound = autoMovieArchetypeBar.AutoMovieArchetypeBar.IBentRound;

  /** A flat bent primitive bar with a rectangular section. */
  export type IBentFlat = autoMovieArchetypeBar.AutoMovieArchetypeBar.IBentFlat;

  /** Inputs of a primitive bar bent through local points. */
  export type IBentInput = autoMovieArchetypeBar.AutoMovieArchetypeBar.IBentInput;

  /** Declare a primitive round bar along `+Y` with end, middle and grip frames. */
  export const straight = autoMovieArchetypeBar.AutoMovieArchetypeBar.straight;

  /** Declare a primitive straight bar between two places. */
  export const between = autoMovieArchetypeBar.AutoMovieArchetypeBar.between;

  /** Declare a primitive bar bent through local points. */
  export const bent = autoMovieArchetypeBar.AutoMovieArchetypeBar.bent;
}
