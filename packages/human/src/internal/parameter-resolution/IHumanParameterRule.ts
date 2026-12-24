import type { IHumanParameterChoice } from "./IHumanParameterChoice";
import type { IHumanParameterColor } from "./IHumanParameterColor";
import type { IHumanParameterGroup } from "./IHumanParameterGroup";
import type { IHumanParameterMeasure } from "./IHumanParameterMeasure";
import type { IHumanParameterRange } from "./IHumanParameterRange";
import type { IHumanParameterRecord } from "./IHumanParameterRecord";
import type { IHumanParameterVariant } from "./IHumanParameterVariant";

/** Runtime grammar of an individual author field. */
export type IHumanParameterRule =
  | IHumanParameterRange
  | IHumanParameterMeasure
  | IHumanParameterChoice
  | IHumanParameterVariant
  | IHumanParameterGroup
  | IHumanParameterRecord
  | IHumanParameterColor;
