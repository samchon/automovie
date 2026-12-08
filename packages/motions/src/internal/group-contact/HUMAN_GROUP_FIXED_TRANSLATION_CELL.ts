import type { IHumanGroupTranslationCell } from "./IHumanGroupTranslationCell";

/** The cell of a member that does not translate: every axis holds no term. */
export const HUMAN_GROUP_FIXED_TRANSLATION_CELL: IHumanGroupTranslationCell = {
  origin: 0,
  axes: [[], [], []],
};
