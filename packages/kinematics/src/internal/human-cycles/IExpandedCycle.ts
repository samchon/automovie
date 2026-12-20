import type { IHumanAction } from "../human-action/IHumanAction";
import type { IPhaseRequest } from "../performance/IPhaseRequest";

export interface IExpandedCycle {
  readonly sequence: IPhaseRequest["sequence"];
  readonly parts: readonly IHumanAction.Part[];
}
