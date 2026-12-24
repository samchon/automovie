import type { IHumanAction } from "../human-action/IHumanAction";
import { barSite } from "./barSite";
import { isBar } from "./isBar";

export function barSites(
  actions: readonly IHumanAction[],
  id: string,
): readonly string[] {
  const sites = new Set<string>();
  for (const action of actions) for (const part of action.parts) {
    if (part.type !== "support" || !isBar(action, part) || part.props.stances)
      continue;
    if (action.row.performer === id) {
      sites.add("gripLeft").add("gripRight").add("soleLeft").add("soleRight");
    } else for (const c of part.props.contacts) {
      const source = barSite(c);
      if (source?.entity === id) sites.add(source.site);
    }
  }
  return [...sites];
}
