import type { IHumanAction } from "../human-action/IHumanAction";
import { goalFrames } from "./goalFrames";

export function goalLinks(
  actions: readonly IHumanAction[],
  id: string,
): readonly string[] {
  return goalFrames(actions, id).links;
}
