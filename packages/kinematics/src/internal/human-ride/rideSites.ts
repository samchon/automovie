import type { IAutoMovieMotionFrameTarget as Target } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { supportSite } from "../human-support/supportSite";

export function rideSites(
  actions: readonly IHumanAction[],
  id: string,
): readonly string[] {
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
        if (posture === "astride")
          sites.add("thighInnerLeft").add("thighInnerRight");
        if (feet || posture === "stand") sites.add("soleLeft").add("soleRight");
        if (part.props.transfer) sites.add("ballLeft").add("ballRight");
      } else if (part.type === "stand" && part.props.on !== undefined) {
        if (own) sites.add("soleLeft").add("soleRight");
        if (part.props.on === id && part.props.deck !== undefined)
          sites.add(part.props.deck);
      } else if (part.type === "contact" && part.props.support.kind === "prop" &&
          part.props.support.subject === id && part.props.support.point !== undefined &&
          (part.props.part === "seat" || part.props.part === "leftUpperLeg" || part.props.part === "rightUpperLeg" ||
            part.props.part === "leftFoot" || part.props.part === "rightFoot"))
        sites.add(part.props.support.point);
      else if (
        part.type === "gripOn" &&
        part.props.take !== true &&
        part.props.target.type === "site"
      )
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
