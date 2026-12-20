import type { IAutoMovieMotionFrameTarget as Target } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

function demands(actions: readonly IHumanAction[], id: string, links: boolean): readonly string[] {
  const names: Set<string> = new Set();
  function visit(target: Target, performer: string): void {
    switch (target.type) {
      case "site":
        if (!links && (target.entity ?? performer) === id) names.add(target.site);
        break;
      case "link":
      case "segment":
        if (links && (target.entity ?? performer) === id) names.add(target.link);
        break;
      case "offset":
      case "extended":
        visit(target.of, performer);
        break;
      case "proportional":
        visit(target.of, performer);
        for (const other of [target.toward, target.x?.from, target.y?.from, target.z?.from])
          if (other) visit(other, performer);
        break;
      case "aimed":
        visit(target.at, performer);
        visit(target.toward, performer);
        visit(target.roll, performer);
        break;
    }
  }
  for (const { row: { performer }, parts } of actions) for (const part of parts) {
    if (part.type !== "custodyPlace" && part.type !== "gripOn") continue;
    const place = part.type === "custodyPlace" ? part.props : part.props.place;
    if (place?.target.type !== "wear") continue;
    if (!links && performer === id)
      names.add(part.props.side === "left" ? "gripLeft" : "gripRight");
    visit(place.target.on, performer);
    if (place.target.seat) visit(place.target.seat, performer);
    if (place.bond) visit(place.bond.to, performer);
    for (const stage of part.props.stages ?? [])
      if (stage.type === "goal") visit(stage.goal.target, performer);
  }
  return [...names];
}

export function dressingSites(actions: readonly IHumanAction[], id: string): readonly string[] {
  return demands(actions, id, false);
}

export function dressingLinks(actions: readonly IHumanAction[], id: string): readonly string[] {
  return demands(actions, id, true);
}
