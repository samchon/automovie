import type { IHumanAction } from "../human-action/IHumanAction";
import { handSite } from "../human-goals/handSite";
import { heldPad } from "./heldPad";

/**
 * The sites of a performer's hands that the laws of these actions read. A hand
 * that is laid somewhere is turned to its ease about its grip, so every law that
 * lays one reads that too.
 */
export function handSites(actions: readonly IHumanAction[], id: string): readonly string[] {
  const sites: Set<string> = new Set();
  for (const { row, parts, score } of actions) {
    if (row.performer !== id) continue;
    if (score) for (const { side, digit } of score.contacts) sites.add(handSite(side, digit)).add(handSite(side, "grip"));
    for (const part of parts) {
      if (part.type === "pressSites" && part.props.arms === "kept" && part.props.side)
        for (const key of part.props.contacts)
          if (key.digit) sites.add(handSite(part.props.side, key.digit));
      if (part.type === "gripDrive") {
        const { side, surface } = part.props.effector;
        sites.add(handSite(side, surface)).add(handSite(side, "grip"));
      }
      if (part.type === "handDriveHeld") {
        sites.add(handSite(part.props.side, "grip"));
        sites.add(handSite(part.props.side, heldPad(part.props.by.digit)));
      }
      if (part.type === "reachFace") sites.add(handSite(part.props.side, "grip"));
      if (part.type === "reachPoint") sites.add(handSite(part.props.side, "indexTip")).add(handSite(part.props.side, "grip"));
      if (part.type === "traceSwipe") sites.add(handSite(part.props.side, "indexPad")).add(handSite(part.props.side, "grip"));
      if (part.type === "traceAlong" && part.props.effector.type === "hand") sites.add(handSite(part.props.effector.side, "grip"));
      if (part.type === "custodyBend") sites.add(handSite(part.props.side, "grip"));
      if (part.type === "withdraw" || part.type === "custodyJuggle") sites.add("gripLeft").add("gripRight");
      if (part.type !== "handSequence") continue;
      const { side, prop, keys } = part.props;
      if (prop !== undefined) sites.add(handSite(side, "grip"));
      for (const key of keys) for (const digit of key.digits)
        if (digit.type === "contact") sites.add(handSite(side, digit.digit));
    }
  }
  return [...sites];
}
