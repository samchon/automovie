import type { IAutoMovieHumanBodyAnatomy } from "@automovie/interface";

import type { HUMAN_BODY_RELATIONS } from "../body-anatomy/body-anatomy/HUMAN_BODY_RELATIONS";
import type { HUMAN_STATED_MEASURES } from "../body-anatomy/body-anatomy/HUMAN_STATED_MEASURES";
import type { HUMAN_PART_MEASURES } from "./HUMAN_PART_MEASURES";

/**
 * A measure of the joint distribution: mm, and `mass` in kg. Those of the head, the hands
 * and the feet are named after their fields. Every measure of the body is one of them,
 * unless another table or a law of its own has it, so a new field asks for its row.
 */
export type HumanMeasureName =
  | (typeof HUMAN_PART_MEASURES)[number]
  | Exclude<
    keyof IAutoMovieHumanBodyAnatomy,
    "sex" | "bodyFatPercentage" | "buttockHeight" | keyof typeof HUMAN_BODY_RELATIONS | (typeof HUMAN_STATED_MEASURES)[number]
  >;
