import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
} from "@automovie/interface";

import { BOXING_GLOVE_BANDS } from "../../internal/training-apparatus/BOXING_GLOVE_BANDS";
import { BOXING_GLOVE_FORM } from "../../internal/training-apparatus/BOXING_GLOVE_FORM";
import { BOXING_GLOVE_UNITS } from "../../internal/training-apparatus/BOXING_GLOVE_UNITS";
import { BOXING_GLOVE_WEIGHTS } from "../../internal/training-apparatus/BOXING_GLOVE_WEIGHTS";
import { createBoxingGloveArchetype } from "../../internal/training-apparatus/createBoxingGloveArchetype";

/** Constructs the boxing glove archetype from its recipe. */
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
    return createBoxingGloveArchetype(params, seed);
  }

  /**
   * The cuff's width and height as a share of the fist's, about three quarters
   * as IBA Appendix 11's side view draws it: a construction proportion read off
   * the figure, which places no contact. It holds until the author states a
   * `cuffShare`.
   */
  export const CUFF: number = BOXING_GLOVE_FORM.cuffShare;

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
   * - `knuckles`: the face's width and height as a share of the fist's.
   */
  export type Dimension =
    | "length" | "height" | "width" | "cuff" | "mass"
    | "cuffShare" | "thumb" | "thumbLength" | "swell" | "knuckles";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = BOXING_GLOVE_UNITS;

  /** The glove weights the rules set. */
  export type Weight = "8oz" | "10oz" | "12oz";

  /**
   * Each weight's mass, kilograms: IBA rule 45.6, "8, 10 and
   * 12 oz gloves (227 to 340 g) by weight category".
   */
  export const WEIGHTS: Readonly<
    Record<Weight, Readonly<Partial<Record<Dimension, number>>>>
  > = BOXING_GLOVE_WEIGHTS;

  /**
   * The parameters: the weight, and any free dimension the author states, inside
   * its published range or not.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;
    width: number;

    /** The hand it is worn on, whose thumb it shows; the left when absent. */
    hand?: "left" | "right";

    /** How deep the padding gives under a measured load; rigid when absent. */
    squeeze?: IAutoMovieModelYieldSqueeze;

    /** The glove's weight by the rules; drawn from the seed when neither it nor a `mass` is stated. */
    weight?: Weight;

    /** The model's id, unique in a scene; `boxingGlove` when absent. */
    id?: string;
  }

  /** The band of each free dimension. */
  export const BANDS: Readonly<
    Record<"length" | "height" | "cuff", IAutoMovieModelBand>
  > = BOXING_GLOVE_BANDS;
}
