import type { IStageWeaponHead } from "./IStageWeaponHead";

/**
 * A ball on a thin connector that swings up to half a turn about the shaft's
 * top. The hinge's axis points out of the silhouette along `+Z`.
 */
export function declareStageLinkedHead(
  height: number,
  shaft: number,
): IStageWeaponHead {
  const pivot = { part: "shaft", align: { y: "max" } } as const;
  return {
    shaft: 0.5,
    parts: [
      {
        id: "connector",
        color: "#bca6df",
        shape: {
          type: "strut",
          radius: 0.32 * shaft,
          from: pivot,
          to: { part: "ornament" },
        },
      },
      {
        id: "ornament",
        color: "#968ccc",
        shape: { type: "sphere", radius: 0.11 * height },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "ornament", align: { y: "max" } },
      },
    ],
    joints: [
      {
        id: "link",
        kind: "hinge",
        at: { ...pivot, facing: { out: { x: 0, y: 0, z: 1 } } },
        travel: 180,
        carries: ["connector", "ornament"],
      },
    ],
    sites: [
      {
        id: "end",
        kind: "surface",
        direction: "along",
        at: { part: "ornament", align: { y: "max" } },
      },
    ],
  };
}
