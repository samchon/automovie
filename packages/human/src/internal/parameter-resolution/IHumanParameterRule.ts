import type { IHumanParameterChoice } from "./IHumanParameterChoice";
import type { IHumanParameterColor } from "./IHumanParameterColor";
import type { IHumanParameterGroup } from "./IHumanParameterGroup";
import type { IHumanParameterRange } from "./IHumanParameterRange";

/** Runtime grammar of an individual author field. */
export type IHumanParameterRule =
  | IHumanParameterRange
  | IHumanParameterChoice
  | IHumanParameterGroup
  | IHumanParameterColor;
