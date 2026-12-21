import type { IStageWeaponHead } from "./IStageWeaponHead";

/** A ball whose top stands at the display height. */
export function declareStageMaceHead(): IStageWeaponHead {
  const height = { dimension: "height" } as const;
  return {
    shaft: 0.8,
    parts: [
      {
        id: "ornament",
        color: "#53575b",
        shape: { type: "sphere", radius: { operator: "*", left: 0.115, right: height } },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "ornament", align: { y: "max" } },
      },
    ],
    sites: [
      {
        id: "point",
        kind: "surface",
        direction: "along",
        at: { part: "ornament", align: { y: "max" } },
      },
      {
        id: "strike",
        kind: "surface",
        direction: "normal",
        at: {
          part: "ornament",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
  };
}
