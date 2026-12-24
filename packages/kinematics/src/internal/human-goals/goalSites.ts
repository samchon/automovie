import type { IHumanAction } from "../human-action/IHumanAction";
import { goalFrames } from "./goalFrames";

export function goalSites(
  actions: readonly IHumanAction[],
  id: string,
): readonly string[] {
  return goalFrames(actions, id).sites;
}
