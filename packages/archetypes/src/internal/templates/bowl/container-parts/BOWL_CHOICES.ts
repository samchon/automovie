import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeBowl } from "../../../../templates/props/AutoMovieArchetypeBowl";
import { VESSEL_MODELS } from "../container-geometry/VESSEL_MODELS";

export const BOWL_CHOICES = {
  model: kindsOf<AutoMovieArchetypeBowl.Model>(VESSEL_MODELS.bowl),
} as const;
