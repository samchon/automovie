import type {
  AutoMovieHumanSex,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { HUMAN_BODY_ANATOMY_MEAN_AGE } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_MEAN_AGE";
import { HUMAN_BODY_ANATOMY_TAPE_FIELD } from "../../internal/body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_TAPE_FIELD";
import { humanBodyAnatomyResolve } from "../../internal/body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanBodyAnatomySexOf } from "../../internal/body-anatomy/body-anatomy/humanBodyAnatomySexOf";

/**
 * The body's measures under their published names, every field of
 * `IAutoMovieHumanBodyAnatomy`: stature, tapes, segment lengths, skeletal
 * breadths, landmark heights and fat percentage. The top hip girth, the
 * width across the back of the shoulders and the breadth and the depth of the forearm,
 * which no survey took, are there only where the person states them.
 *
 * The measures of adults vary together. A measure that the person did not state
 * is the mean among adults of the same sex who share every stated one, by the
 * joint distribution of the measures (ANSUR 1988, NATICK/TR-89/044, and the
 * surveys that took what it did not). At the chest, the natural waist and the
 * hip, the breadth, depth and girth are then held inside the range the stated
 * ones leave in their box, so an estimate never causes a contradiction.
 */
export namespace AutoMovieHumanBodyAnatomy {
  /**
   * Every body measure of a person under its published name, stated or
   * estimated. A person of whom nothing is stated has the means of the sex.
   *
   * @param params Public input.
   * @returns The person's measures, world millimetres and percent.
   */
  export function resolve(
    params: IAutoMovieHumanParameters,
  ): IAutoMovieHumanBodyMeasures {
    return humanBodyAnatomyResolve(params);
  }

  /**
   * The sex whose statistics a person's omitted measures follow: the person's,
   * else female.
   *
   * @param params Public input.
   */
  export function sexOf(params: IAutoMovieHumanParameters): AutoMovieHumanSex {
    return humanBodyAnatomySexOf(params);
  }

  /** Mean age by sex, years; ANSUR 1988, 26.2 and 27.2. */
  export const MEAN_AGE = HUMAN_BODY_ANATOMY_MEAN_AGE;

  /** The anatomy record's field for each body control it replaces. */
  export const TAPE_FIELD = HUMAN_BODY_ANATOMY_TAPE_FIELD;
}
