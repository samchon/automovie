import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { HANDRAIL_BAR_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeHandrailBar/HANDRAIL_BAR_CONSTANTS";
const { HANDRAIL_BAR_BANDS, HANDRAIL_BAR_COLORS, HANDRAIL_BAR_FORMS, HANDRAIL_BAR_REFERENCE, HANDRAIL_BAR_UNITS, HANDRAIL_BAR_WALLS } = HANDRAIL_BAR_CONSTANTS;
import { declareHandrailBarPart } from "../../internal/templates/AutoMovieArchetypeHandrailBar/declareHandrailBarPart";

/** Declares a level architectural or apparatus bar that a person holds or hangs from. */
export namespace AutoMovieArchetypeHandrailBar {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /**
   * - `high`: a gymnastics high bar on two posts.
   * - `grab`: a grab bar standing off a wall behind it.
   * - `rail`: a level handrail on posts.
   */
  export type Kind = "high" | "grab" | "rail";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = ["high", "grab", "rail"];

  /** What a bar is by its traits. */
  export interface IForm {
    readonly name: string;
    readonly held: "posts" | "wall";
  }

  /** The traits of each kind, for an author who changes one of them. */
  export const FORMS: Readonly<Record<Kind, Readonly<IForm>>> = HANDRAIL_BAR_FORMS;

  /** The parts that have a color of their own: the bar and what holds it. */
  export type Colored = "bar" | "support";

  /** Authored colors where none are stated. */
  export const COLORS: Readonly<Record<Colored, string>> = HANDRAIL_BAR_COLORS;

  /** What holds a bar where its author states none, metres and kilograms. */
  export const REFERENCE = HANDRAIL_BAR_REFERENCE;

  /** The affordance id: `bar`, the whole bar, gripped from above. */
  export type Affordance = "bar";

  /** The free dimensions, metres unless stated. */
  export type Dimension = "height" | "diameter" | "length" | "post" | "gap" | "mass";

  /** Where a bar's sizes come from. */
  export type Source = "published" | "specimen";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = HANDRAIL_BAR_UNITS;

  /** The walls a grab bar is on: the rear wall and the side wall. */
  export type Wall = "rear" | "side";

  /** Each kind's walls with the least length each takes, metres (2010 ADA Standards 604.5). */
  export const WALLS: Readonly<Partial<Record<Kind, Readonly<Record<Wall, Readonly<Partial<Record<Dimension, number>>>>>>>> = HANDRAIL_BAR_WALLS;

  /** The cited band of each free dimension, by kind. */
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>> = HANDRAIL_BAR_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Parameters for declaring a horizontal bar as a reusable part. */
  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly kind?: Kind;
    readonly form?: IForm;
    readonly source?: Source;
    readonly wall?: Wall;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Authored input alias matching {@link IPartParams}. */
  export type IFormedParams = IPartParams;
  export type IInput = IPartParams;

  /** Declare a horizontal bar as a reusable part exposing the `bar` grip site. */
  export function part(params: IPartParams = { kind: "high" }): IAutoMoviePartAssembly {
    return declareHandrailBarPart(params);
  }
}
