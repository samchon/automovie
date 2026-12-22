import type { IAutoMovieMotionFrameTarget as Target } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { handSite } from "../human-goals/handSite";

/** The sites of a performer or a prop that the traces of these actions read. */
export function traceSites(actions: readonly IHumanAction[], id: string): readonly string[] {
  const sites: Set<string> = new Set();
  for (const { row, parts } of actions) {
    function visit(target: Target | undefined): void {
      if (!target) return;
      if (target.type === "site" && (target.entity ?? row.performer) === id) sites.add(target.site);
      if (target.type === "offset" || target.type === "extended" || target.type === "proportional")
        visit(target.of);
      if (target.type === "proportional") {
        visit(target.toward);
        for (const length of [target.x, target.y, target.z]) visit(length?.from);
      }
    }
    for (const part of parts) {
      if (part.type === "traceSwipe") visit(part.props.screen);
      if (part.type !== "traceAlong") continue;
      const { effector, frame, elbow, contact } = part.props;
      visit(frame);
      if (elbow?.type === "pole") visit(elbow.target);
      if (contact?.type === "slab") visit(contact.of);
      if (effector.type === "hand" && row.performer === id) sites.add(handSite(effector.side, effector.surface));
    }
  }
  return [...sites];
}
