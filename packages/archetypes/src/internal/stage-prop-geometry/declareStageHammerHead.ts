import type { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import type { IStageWeaponHead } from "./IStageWeaponHead";

const dim = quantity<AutoMovieArchetypeStageWeaponProp.Dimension>;

/** A block on the shaft's end, set off toward `+X`, where it strikes. */
export function declareStageHammerHead(color: string): IStageWeaponHead {
  return {
    parts: [
      {
        id: "ornament",
        color,
        shape: {
          type: "box",
          width: dim("headWidth"),
          height: dim("headLength"),
          depth: dim("headDepth"),
        },
      },
    ],
    // The shaft runs up through the block.
    fits: [{ parts: ["shaft", "ornament"], depth: scaled(0.5, dim("headDepth")) }],
    connections: [
      {
        parent: {
          part: null,
          offset: { x: dim("headOffset"), y: dim("height") },
        },
        child: { part: "ornament", align: { y: "max" } },
      },
    ],
    sites: [
      {
        id: "face",
        at: {
          part: "ornament",
          align: { x: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
  };
}
