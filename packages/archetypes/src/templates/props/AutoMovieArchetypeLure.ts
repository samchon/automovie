import { LURE_REFERENCE } from "../../internal/templates/props-equipment/hand-prop-parts/LURE_REFERENCE";
import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { declareLurePart } from "../../internal/templates/props-equipment/hand-prop-parts/declareLurePart";
import { LURE_BUILD } from "../../internal/templates/props-equipment/handheld-accessories/LURE_BUILD";
import { LURE_COLORS } from "../../internal/templates/props-equipment/handheld-accessories/LURE_COLORS";
import { LURE_UNITS } from "../../internal/templates/props-equipment/handheld-accessories/LURE_UNITS";

/** Declares a fishing plug with a diving lip and two treble hooks. */
export namespace AutoMovieArchetypeLure {

  /**
   * The affordance id `eye`: the ring at the body's front end, half the lure's
   * `length` along `+Z` from its centre, a socket the line ties to. Its `+Y`
   * points out along `+Z` and its `+X` along `X`. `frontHook` and `rearHook` are
   * the hinges the two treble hooks swing fore and aft on.
   */
  export type Affordance = "eye" | "frontHook" | "rearHook";

  /**
   * The dimensions supplied by the author: the body's length and thickness and
   * the whole lure's mass; how far the `lip` reaches down, how long a `hook` is
   * and the `wire` it is bent from.
   */
  export type Dimension =
    | "hook"
    | "length"
    | "lip"
    | "mass"
    | "thickness"
    | "wire";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = LURE_UNITS;

  /** What shapes a plug beside its sizes. */
  export interface IBuild {
    /**
     * The body's outline from tail to nose, each point a share of the length and of
     * the half thickness.
     */
    section: readonly (readonly [along: number, out: number])[];

    /** The lip's width, as a share of the thickness. */
    lipWidth: number;

    /**
     * The eye of each hook, below the body's axis as a share of the thickness and
     * ahead of its middle as a share of the length.
     */
    hangs: Readonly<
      Record<"frontHook" | "rearHook", Readonly<Record<"down" | "ahead", number>>>
    >;

    /** How many points each hook has. */
    points: number;

    /** Where a point ends beside the shank and above its bend, as shares of the hook. */
    point: Readonly<Record<"out" | "up", number>>;

    /** How far each way a hook swings before it lies against the body, degrees. */
    swing: number;
  }

  /** The build of a plug that states nothing else. */
  export const BUILD: Readonly<IBuild> = LURE_BUILD;

  /** What of a plug has a colour of its own. */
  export type Colored = keyof typeof LURE_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = LURE_COLORS;

  /**
   * The dimensions fixed by the author, and an optional scene id. Lip, hook and
   * wire left out are estimated shares of the body.
   */
  export interface IParams
    extends
      Record<"length" | "mass" | "thickness", number>,
      Partial<Record<"hook" | "lip" | "wire", number>>,
      Readonly<Partial<Record<"detail", "low" | "high">>> {
    location?: IAutoMovieCompilerLocation;
    /** A unique scene identifier, defaulting to the family name. */
    id?: string;

    /** What differs from {@link BUILD}. */
    build?: Readonly<Partial<IBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Reference specimen measurements in metres and kilograms, for display and
   * for callers without a measured lure.
   */
  export const REFERENCE: Readonly<
    Record<"length" | "thickness" | "mass", number>
  > = LURE_REFERENCE;

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a fishing plug is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** What differs from {@link BUILD}. */
    readonly build?: Readonly<Partial<IBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Mass of the lure, kilograms. */
    readonly kg?: number;
  }

  /**
   * Declare a fishing lure lying along `+Z` with `eye` and swinging `frontHook` and `rearHook`.
   *
   * @param params What differs from {@link REFERENCE}.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareLurePart(params);
  }
}
