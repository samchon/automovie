import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IHumanAction } from "./IHumanAction";

export function gripSites(actions: readonly IHumanAction[], id: string): readonly string[] {
  const sites = new Set<string>();
  function select(side?: AutoMovieHumanSide): void {
    if (side) sites.add(side === "left" ? "gripLeft" : "gripRight");
  }
  for (const { row, parts } of actions) for (const part of parts) {
    if (part.type === "custodyShare") {
      for (const holder of part.props.holders)
        if ((holder.subject ?? row.performer) === id) select(holder.side);
      continue;
    }
    if (row.performer !== id) continue;
    if (part.type === "custodyPush") {
      for (const { side } of part.props.handles) {
        select(side);
        if (part.props.contact === "palm") sites.add(side === "left" ? "palmLeft" : "palmRight");
      }
      continue;
    }
    if (part.type === "handSequence" || part.type === "handDriveHeld") {
      if (part.props.prop !== undefined) select(part.props.side);
    } else if (part.type === "gripDrive") select(part.props.effector.side);
    else if (part.type === "gripDriveTool") select(part.props.side);
    else if (part.type === "reachFace") {
      if (part.props.prop !== undefined) select(part.props.side);
    } else if (part.type === "gripOn" || part.type === "custodyTool") {
      select(part.props.side);
      if (part.type === "gripOn" && parts.some((p) => p.type === "support" &&
          p.props.contacts?.some((c) => c.effector.type === "held" && c.effector.prop === part.props.target.entity)))
        sites.add(part.props.side === "left" ? "palmLeft" : "palmRight");
    }
    else if (part.type === "custodyCradle") {
      select(part.props.crook);
      sites.add(part.props.crook === "left" ? "palmRight" : "palmLeft");
    } else if (part.type === "custodyLaunch" || part.type === "custodyCarry") {
      for (const side of part.props.sides) select(side);
    } else if (part.type === "custodyPlace" || part.type === "custodyMove") {
      select(part.type === "custodyPlace" ? part.props.side : part.props.lead);
      select(part.props.support?.side);
    } else if (part.type === "custodyGive" || part.type === "custodyReceive") {
      select(part.props.side);
      // A hand that stops short of a prop is measured to the tip of its longest finger.
      if (part.type === "custodyReceive" && part.props.outcome === "withdraw")
        sites.add(part.props.side === "left" ? "middleTipLeft" : "middleTipRight");
    } else if (part.type === "moveHeld") {
      select(part.held.side);
      if (part.props.support && part.held.side) select(part.held.side === "left" ? "right" : "left");
    }
  }
  return [...sites];
}
