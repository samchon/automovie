import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeTorch } from "../../../../templates/props/AutoMovieArchetypeTorch";
import { TORCH_MODELS } from "../practical-lighting/TORCH_MODELS";

export const TORCH_CHOICES = {
  model: kindsOf<AutoMovieArchetypeTorch.Model>(TORCH_MODELS),
} as const;
