import type { IModelCrossing } from "./IModelCrossing";

/** The part of a line that lies in a solid. */
export interface IModelClip {
  readonly enter: IModelCrossing;
  readonly exit: IModelCrossing;
}
