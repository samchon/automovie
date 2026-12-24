import type { IAutoMovieMotionFrameTarget as Target } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

export function traceSites(
  actions: readonly IHumanAction[],
  id: string,
): readonly string[] {
  const sites: Set<string> = new Set();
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
      if (part.type !== "traceAlong") continue;
      visit(part.props.frame);
      if (part.props.elbow?.type === "pole") visit(part.props.elbow.target);
    }
  }
  return [...sites];
}
