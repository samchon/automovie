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
    switch (part.type) {
      case "handSequence":
        if (part.props.prop !== undefined) select(part.props.side);
        break;
      case "gripDrive": select(part.props.effector.side); break;
      case "gripOn": select(part.props.side); break;
      case "custodyCradle":
        select(part.props.crook);
        sites.add(part.props.crook === "left" ? "palmRight" : "palmLeft");
        break;
      case "custodyTool": select(part.props.side); break;
      case "custodyLaunch":
      case "custodyCarry":
        for (const side of part.props.sides) select(side);
        break;
      case "custodyPlace":
        select(part.props.side);
        select(part.props.support?.side);
        break;
      case "custodyMove":
        select(part.props.lead);
        select(part.props.support?.side);
        break;
      case "moveHeld":
        select(part.held.side);
        if (part.props.support && part.held.side) select(part.held.side === "left" ? "right" : "left");
        break;
    }
  }
  return [...sites];
}
