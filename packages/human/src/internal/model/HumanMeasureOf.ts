import type { HUMAN_MEASURES } from "./HUMAN_MEASURES";
import type { IHumanMeasure } from "./IHumanMeasure";

/** The names of the measures of one kind. */
export type HumanMeasureOf<Kind extends IHumanMeasure["type"]> = {
  [Name in keyof typeof HUMAN_MEASURES]:
    (typeof HUMAN_MEASURES)[Name] extends { readonly type: Kind } ? Name : never;
}[keyof typeof HUMAN_MEASURES];
