import type { SMOKING_PROP_DRAW_MODELS } from "./SMOKING_PROP_DRAW_MODELS";

/*
 * The lighters read: BIC's Maxi J26 and Mini J25.
 */
/**
 * The read model names each kind selects from in `MODELS`, `never` for a kind
 * without read models. A `specimen` is its author's own.
 */
export interface ISmokingPropDrawKindModels {
  cigarette: never;
  lighter: keyof typeof SMOKING_PROP_DRAW_MODELS.lighter | "specimen";
}
