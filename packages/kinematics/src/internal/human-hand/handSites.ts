import type { IHumanAction } from "../human-action/IHumanAction";
import { handSite } from "../human-goals/handSite";
import { heldPad } from "./heldPad";

export function handSites(actions: readonly IHumanAction[], id: string): readonly string[] {
  const sites: Set<string> = new Set();
  for (const { row, parts } of actions) {
    if (row.performer !== id) continue;
    for (const part of parts) {
      if (part.type === "gripDrive")
        sites.add(handSite(part.props.effector.side, part.props.effector.surface));
      if (part.type === "handDriveHeld") {
        sites.add(handSite(part.props.side, "grip"));
        sites.add(handSite(part.props.side, heldPad(part.props.by.digit)));
      }
      if (part.type !== "handSequence") continue;
      const { side, prop, keys } = part.props;
      if (prop !== undefined) sites.add(handSite(side, "grip"));
      for (const key of keys) for (const digit of key.digits)
        if (digit.type === "contact") sites.add(handSite(side, digit.digit));
    }
  }
  return [...sites];
}
