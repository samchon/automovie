import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeSled } from "../../../../templates/gym/AutoMovieArchetypeSled";
import { SLED_MODELS } from "../training-apparatus/SLED_MODELS";

export const SLED_CHOICES = {
  model: kindsOf<AutoMovieArchetypeSled.Model>(SLED_MODELS),
} as const;
