import type { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import type { IStageWeaponHead } from "./IStageWeaponHead";

const dim = quantity<AutoMovieArchetypeStageWeaponProp.Dimension>;

/** A padded ball whose top stands at the display height. */
export function declareStageMaceHead(color: string): IStageWeaponHead {
  return {
    parts: [
      {
        id: "ornament",
        color,
        shape: { type: "sphere", radius: scaled(0.5, dim("headWidth")) },
      },
    ],
    // The shaft runs up into the ball.
    fits: [{ parts: ["shaft", "ornament"], depth: scaled(0.5, dim("headWidth")) }],
    connections: [
      {
        parent: { part: null, offset: { y: dim("height") } },
        child: { part: "ornament", align: { y: "max" } },
      },
    ],
    sites: [
      {
        id: "tip",
        at: { part: "ornament", align: { y: "max" } },
      },
      {
        id: "face",
        at: {
          part: "ornament",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
  };
}
