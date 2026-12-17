import type { IStageWeaponHead } from "./IStageWeaponHead";

/** A block set off toward `+X`, where it strikes. */
export function declareStageHammerHead(height: number): IStageWeaponHead {
  return {
    shaft: 0.8,
    parts: [
      {
        id: "ornament",
        color: "#968ccc",
        shape: {
          type: "box",
          width: 0.24 * height,
          height: 0.2 * height,
          depth: 0.095 * height,
        },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { x: 0.06 * height, y: 0.9 * height } },
        child: { part: "ornament" },
      },
    ],
    sites: [
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: "ornament",
          align: { x: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
  };
}
