import type { IPrepared as IHumanFormationPrepared } from "../human-formation/IPrepared";

/** Members placed by a prepared formation. */
export interface IFormationPlacement {
  type: "formation";
  prepared: IHumanFormationPrepared;
}
