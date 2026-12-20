import type { IObservation } from "../inputs";
import type { IFrame } from "./IFrame";

export function record(frame: IFrame, observation: IObservation): void {
  frame.reads.push(observation);
  frame.durability = Math.min(frame.durability, observation.durability);
  frame.changed = Math.max(frame.changed, observation.revision);
}
