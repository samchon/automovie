import type { IAutoMovieMotionFrameTarget as Target } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { supportSite } from "../human-support/supportSite";

export function rideSites(actions: readonly IHumanAction[], id: string): readonly string[] {
  const sites: Set<string> = new Set();
  function select(target: Target | undefined): void {
    if (target?.type === "site" && target.entity === id) sites.add(target.site);
  }
  for (const { row, parts } of actions) {
    const own: boolean = row.performer === id;
    for (const part of parts) {
      if (part.type === "ride") {
        const { site, posture, feet } = part.props;
        select(site);
        select(feet?.left);
        select(feet?.right);
        if (!own) continue;
        if (posture === "seat" || posture === "astride") sites.add("seat");
        if (feet || posture === "stand") sites.add("soleLeft").add("soleRight");
      } else if (part.type === "stand" && part.props.on !== undefined && own)
        sites.add("soleLeft").add("soleRight");
      else if (part.type === "gripOn" && part.props.take === false && part.props.target.type === "site")
        select(part.props.target);
      else if (part.type === "footPlant" && part.props.track === "live") {
        const { side, point, target } = part.props;
        select(target);
        if (own) sites.add(supportSite({ type: "foot", side, point })!);
      }
    }
  }
  return [...sites];
}
