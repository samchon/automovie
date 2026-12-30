import type {
  AutoMovieModelMaterial,
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import{ kindsOf } from "../../../internal/authored-measures/kindsOf";
import { declareTargetPart } from "../../../internal/sport-parts/declareTargetPart";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { TARGET_COLORS } from "../../../internal/shooting-target/TARGET_COLORS";
import { TARGET_DRESSES } from "../../../internal/shooting-target/TARGET_DRESSES";
import { TARGET_FORMS } from "../../../internal/shooting-target/TARGET_FORMS";
import { TARGET_REFERENCE } from "../../../internal/shooting-target/TARGET_REFERENCE";
import { TARGET_UNITS } from "../../../internal/shooting-target/TARGET_UNITS";
import { createTargetArchetype } from "../../../internal/shooting-target/createTargetArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a dartboard or the target of an archer. */
export namespace AutoMovieArchetypeTarget {
  /**
   * A target of colored rings that a dart or an arrow sticks in.
   *
   * It looks along `+Z` with its back at `z = 0` and the floor at `y = 0`. A
   * dartboard hangs on a wall behind it; an archery target stands on its own
   * legs, which reach behind it. `face` is the scoring face with its middle at
   * the bull, `+Y` out of the target.
   *
   * Use `detail: "high"` for the band round a dartboard, or the foam layers of a butt and its
   * wooden stand.
   *
   * @param params The kind, and what the author states in place of its form,
   *   sizes and colors.
   * @param seed No dimension is drawn; kept for a caller that seeds every model.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeTarget.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTarget.Affordance,
    AutoMovieArchetypeTarget.Dimension
  > {
    const { detail, ...target } = params;
    const { round } = { ...FORMS[target.kind], ...target.form };
    return dressModel(
      createTargetArchetype(target, seed),
      detail,
      TARGET_DRESSES[round ? "round" : "square"],
    );
  }

  /**
   * The kinds:
   *
   * - `dartboard`: a round sisal board of 20 sectors with its bull 1.73 m high.
   * - `archery`: a foam butt on a stand with a 122 cm paper face of five colors.
   */
  export type Kind = "dartboard" | "archery";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    dartboard: true,
    archery: true,
  });

  /** The affordance ids: `face`, the scoring face about its middle. */
  export type Affordance = "face";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `face`: across the outermost scoring ring.
   * - `width`, `height`: the whole target; a round one takes its `width`.
   * - `depth`: the body behind the scoring face.
   * - `layer`: the scoring face itself.
   * - `middle`: the face's middle above the floor.
   * - `mass`: kilograms, with the stand where there is one.
   */
  export type Dimension =
    | "face"
    | "width"
    | "height"
    | "depth"
    | "layer"
    | "middle"
    | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    TARGET_UNITS;

  /** What a dimension is where the author states none, by kind. */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = {
    dartboard: TARGET_REFERENCE.dartboard,
    archery: { ...TARGET_REFERENCE.archery, mass: 20 },
  };

  /** What a target is by its traits. */
  export interface IForm {
    /** What it is called, which is the model's name. */
    name: string;

    /** Whether its body is round; a box otherwise. */
    round: boolean;

    /**
     * How many sectors a ring of two colors is cut into, an even number; read only
     * where a ring has two.
     */
    sectors: number;

    /**
     * The scoring rings from the middle outward; the last ends at 1.
     *
     * @minItems 1
     */
    rings: readonly IRing[];

    /** Whether the layer goes on past the last ring to the edge of a round body. */
    surround: boolean;

    /** The numbers on the surround, or `null` where it has none. */
    numbers: INumbers | null;

    /** The legs it stands on, or `null` where it hangs on a wall. */
    stand: IStand | null;

    /** What the body is made of. */
    material: AutoMovieModelMaterial;
  }

  /** One scoring ring. */
  export interface IRing {
    /** Its outer radius, of the face's. */
    to: IAutoMovieModelDeclaration.IExpression<never>;

    /**
     * Its color, or the two that its sectors take in turn, the first at the top.
     * The innermost is a disc of its first.
     */
    colors: readonly [Colored] | readonly [Colored, Colored];
  }

  /** Numbers of bent wire round the scoring face. */
  export interface INumbers {
    /** Whole numbers, each once, from the top clockwise as the thrower sees them. */
    order: readonly number[];

    /** How tall a number is, of the target's width. */
    height: number;

    /** From the middle of one figure to the next of its number, of their height. */
    advance: number;

    /** Diameter of the wire, of the target's width. */
    wire: number;
  }

  /** Two legs behind the target, one that props them and a ledge it stands on. */
  export interface IStand {
    /** Between the two legs, of the target's width. */
    apart: number;

    /** Diameter of a leg, of the target's width. */
    thick: number;

    /** How far the prop reaches back, of the height of the face's middle. */
    back: number;

    /** Height of the ledge, of the target's width. */
    ledge: number;
  }

  /** The traits of each kind, for an author who changes one of them. */
  export const FORMS: Readonly<Record<Kind, IForm>> = TARGET_FORMS;

  /** What has a color of its own: the names of the rings' colors and the parts. */
  export type Colored =
    | "body"
    | "surround"
    | "numbers"
    | "dark"
    | "light"
    | "red"
    | "green"
    | "white"
    | "black"
    | "blue"
    | "gold"
    | "stand";

  /** The color of each where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = TARGET_COLORS;

  /** The parameters: the kind, and what the author states beside it. */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Which target. */
    kind: Kind;

    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; its kind when absent. */
    id?: string;

    /** Traits in place of the kind's. */
    form?: Partial<IForm>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** A dartboard or archery target as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly kind?: Kind;
    readonly massKg?: PartMeasure;
    readonly form?: Partial<IForm>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a dartboard or archery target as one part facing `+Z`.
   *
   * Exposes `face`.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareTargetPart(params);
  }
}
