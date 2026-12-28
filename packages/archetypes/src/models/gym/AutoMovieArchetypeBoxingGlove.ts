import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { declareBoxingGlovePart } from "../../internal/gym-parts/declareBoxingGlovePart";
import { BOXING_GLOVE_BANDS } from "../../internal/training-apparatus/BOXING_GLOVE_BANDS";
import { BOXING_GLOVE_UNITS } from "../../internal/training-apparatus/BOXING_GLOVE_UNITS";
import { BOXING_GLOVE_WEIGHTS } from "../../internal/training-apparatus/BOXING_GLOVE_WEIGHTS";
import { TRAINING_COLORS } from "../../internal/training-apparatus/TRAINING_COLORS";
import { createBoxingGloveArchetype } from "../../internal/training-apparatus/createBoxingGloveArchetype";
import { detailBoxingGlove } from "../../internal/training-apparatus/detailBoxingGlove";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** One padded boxing glove with its cuff. */
export namespace AutoMovieArchetypeBoxingGlove {
  /**
   * A boxing glove, lying on its palm with the fist toward `+Z` and the cuff
   * back along `-Z`: a rounded fist that swells from the cuff to the knuckles and a
   * thumb along one side of it.
   *
   * `wear` is the socket the hand goes into: the fist's hollow where the palm's
   * middle sits, `+Y` out of the cuff's mouth along `-Z`, the way the hand
   * comes in. `face` is the striking face, the knuckle end of the fist, `+Y`
   * out along `+Z`, the way a punch lands.
   *
   * Use `detail: "high"` for a stuffed fist and thumb, the welt at the wrist and a bound
   * cuff with its strap. A fist whose padding gives keeps its plain form.
   *
   * @param params The glove's measures, its hand and how far its padding gives.
   * @param seed Selects remaining catalogue or regulation dimensions.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeBoxingGlove.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBoxingGlove.Affordance,
    AutoMovieArchetypeBoxingGlove.Dimension
  > {
    const { detail, ...glove } = params;
    return detailBoxingGlove(createBoxingGloveArchetype(glove, seed), detail);
  }

  /**
   * The affordance ids:
   *
   * - `wear`: the socket the hand goes into, `+Y` out of the cuff.
   * - `face`: the striking face at the knuckle end.
   */
  export type Affordance = "wear" | "face";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: the fist from the cuff's seam to the knuckle end, along `Z`.
   * - `height`: the fist's, along `Y`.
   * - `width`: the fist's across, along `X`.
   * - `cuff`: the cuff's length behind the fist.
   * - `mass`: kilograms.
   * - `cuffShare`: the cuff's width and height as a share of the fist's.
   * - `thumb`, `thumbLength`: the thumb's thickness and its length along `Z`.
   * - `swell`: the share of the fist's length over which it swells from the cuff,
   *   and over which it rounds off again.
   * - `bevel`: how much of half the width and the height each corner of a section is cut
   *   by, a share.
   * - `knuckles`: the face's width and height as a share of the fist's.
   */
  export type Dimension =
    | "length" | "height" | "width" | "cuff" | "mass"
    | "cuffShare" | "thumb" | "thumbLength" | "swell" | "bevel" | "knuckles";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = BOXING_GLOVE_UNITS;

  /** The glove weights the rules set. */
  export type Weight = keyof typeof BOXING_GLOVE_WEIGHTS;

  /**
   * Each weight's mass, kilograms: IBA rule 45.6, "8, 10 and
   * 12 oz gloves (227 to 340 g) by weight category".
   */
  export const WEIGHTS: Readonly<
    Record<Weight, Readonly<Partial<Record<Dimension, number>>>>
  > = BOXING_GLOVE_WEIGHTS;

  /**
   * The parts that have a color of their own:
   *
   * - `leather`: all of it.
   */
  export type Colored = "leather";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = TRAINING_COLORS.boxingGlove;

  /**
   * The parameters: the weight, and any free dimension the author states, inside
   * its published range or not.
   */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    width: number;

    /** The hand it is worn on, whose thumb it shows; the left when absent. */
    hand?: "left" | "right";

    /** How deep the padding gives under a measured load; rigid when absent. */
    squeeze?: IAutoMovieModelYieldSqueeze;

    /**
     * The glove's weight by the rules, or a `specimen`'s, whose author states its
     * `mass`; drawn from the seed when absent.
     */
    weight?: Weight | "specimen";

    /** The model's id, unique in a scene; `boxingGlove` when absent. */
    id?: string;
  }

  /** The band of each free dimension. */
  export const BANDS: Readonly<
    Record<"length" | "height" | "cuff", IAutoMovieModelBand | IAutoMovieModelValue>
  > = BOXING_GLOVE_BANDS;

  /**
   * The names a caller may choose from, by the parameter that takes them. A `specimen`,
   * of which the author states the sizes, is not among them.
   */
  export const CHOICES = {
    weight: kindsOf<Weight>(BOXING_GLOVE_WEIGHTS),
  } as const;

  /** Reference glove width in metres. */
  export const REFERENCE = { width: 0.13 } as const;

  /** A boxing glove as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly weight?: Weight | "specimen";
    readonly hand?: "left" | "right";
    readonly massKg?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a padded boxing glove as one part lying on its palm with its fist toward `+Z`.
   *
   * Exposes `wear` and `face`.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareBoxingGlovePart(params);
  }
}
