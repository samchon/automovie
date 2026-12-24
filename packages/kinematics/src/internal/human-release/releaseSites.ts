import type { IAutoMovieMotionFrameTarget as Target } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { handSite } from "../human-goals/handSite";

export function releaseSites(
  actions: readonly IHumanAction[],
  id: string,
): readonly string[] {
  const sites = new Set<string>();
  for (const { row, parts } of actions) {
    function visit(target: Target | undefined): void {
      if (!target) return;
      if (target.type === "site" && (target.entity ??
        row.performer) === id)
        sites.add(target.site);
      if (
        target.type === "offset" ||
        target.type === "extended" ||
        target.type === "proportional"
      )
        visit(target.of);
      if (target.type === "proportional") {
        visit(target.toward);
        for (const length of [target.x, target.y, target.z])
          visit(length?.from);
      }
    }
    for (const part of parts) {
      if (part.type !== "custodyLaunch") continue;
      const { aim, swing } = part.props;
      if (aim.type === "target" || aim.type === "angle") visit(aim.target);
      if (aim.type === "velocity") visit(aim.frame);
      visit(swing?.point);
      for (const stage of swing?.stages ?? []) {
        if (stage.type !== "goal") continue;
        const { effector, target } = stage.goal;
        if (row.performer === id && effector.type === "hand")
          sites.add(handSite(effector.side, effector.surface));
        visit(target);
      }
    }
  }
  return [...sites];
}
