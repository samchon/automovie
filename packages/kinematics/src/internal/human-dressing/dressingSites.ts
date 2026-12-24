import type { IAutoMovieMotionFrameTarget as Target } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { handSite } from "../human-goals/handSite";

export function dressingSites(actions: readonly IHumanAction[], id: string) {
  const sites = new Set<string>();
  const links = new Set<string>();
  function visit(target: Target, performer: string): void {
    if (target.type === "site") {
      if ((target.entity ?? performer) === id) sites.add(target.site);
    } else if (target.type === "link" || target.type === "segment") {
      if ((target.entity ?? performer) === id) links.add(target.link);
    } else if (target.type === "offset" || target.type === "extended") {
      visit(target.of, performer);
    } else if (target.type === "proportional") {
      visit(target.of, performer);
      for (
        const other of
        [target.toward, target.x?.from, target.y?.from, target.z?.from]
      )
        if (other) visit(other, performer);
    } else if (target.type === "aimed") {
      visit(target.at, performer);
      visit(target.toward, performer);
      visit(target.roll, performer);
    }
  }
  for (const { row: { performer }, parts } of actions) for (const part of parts) {
    if (part.type === "handSeparatingZip") {
      if (performer === id) for (const side of ["left", "right"] as const)
        for (const site of ["grip", "thumbPad", "indexPad"] as const)
          sites.add(handSite(side, site));
      for (const slider of [part.props.pin, part.props.pull])
        for (const face of slider.pull) visit(face, performer);
    }
    if (part.type === "handFasten") {
      if (performer === id) {
        sites.add(handSite(part.props.side, "grip"));
        sites.add(handSite(part.props.side, "thumbPad"));
        sites.add(handSite(part.props.side, "indexPad"));
      }
      const { fastener } = part.props;
      for (
        const target of
        fastener.type === "zip" ? fastener.pull : [fastener.button, fastener.opening]
      )
        visit(target, performer);
    }
    if (part.type === "reachOverHead") {
      const wearer = part.props.partner ?? performer;
      if (performer === id) {
        sites.add("gripLeft");
        sites.add("gripRight");
      }
      if (wearer === id) {
        sites.add("crown");
        if ("type" in part.props && part.props.type === "neckLoop")
          sites.add("nape");
      }
      continue;
    }
    if (part.type !== "custodyPlace" && part.type !== "gripOn") continue;
    const place = part.type === "custodyPlace" ? part.props : part.props.place;
    if (place?.target.type !== "wear") continue;
    if (performer === id)
      sites.add(part.props.side === "left" ? "gripLeft" : "gripRight");
    visit(place.target.on, performer);
    if (place.target.seat) visit(place.target.seat, performer);
    if (place.bond) visit(place.bond.to, performer);
    for (const stage of part.props.stages ?? [])
      if (stage.type === "goal") visit(stage.goal.target, performer);
  }
  return { sites, links };
}
