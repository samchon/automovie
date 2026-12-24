import type { IHumanAction } from "../human-action/IHumanAction";
import { supportSite } from "../human-support/supportSite";
import { isMount } from "./isMount";

export function mountSites(
  actions: readonly IHumanAction[],
  id: string,
): readonly string[] {
  const names: Set<string> = new Set();
  for (const action of actions) for (const part of action.parts) {
    if (part.type !== "support" || !isMount(action, part)) continue;
    for (const { effector, target } of part.props.contacts!) {
      if (action.row.performer === id) {
        const name: string | undefined = effector.type === "region"
          ? effector.region
          : supportSite(effector);
        if (name) names.add(name);
      }
      if (
        target &&
        "type" in target &&
        target.type === "site" &&
        target.entity === id
      )
        names.add(target.site);
    }
  }
  return [...names];
}
