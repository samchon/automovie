import type { IPrepared as IHumanFormationPrepared } from "../human-formation/IPrepared";

export interface IFormationPlacement {
  type: "formation";
  prepared: IHumanFormationPrepared;
}
