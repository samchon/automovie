import type { IStageWeaponHead } from "./IStageWeaponHead";

/** A block set off toward `+X`, where it strikes. */
export function declareStageHammerHead(): IStageWeaponHead {
  const height = { dimension: "height" } as const;
  const scaled = (factor: number) =>
    ({ operator: "*", left: factor, right: height }) as const;
  return {
    shaft: 0.8,
    parts: [
      {
        id: "ornament",
        color: "#53575b",
        shape: {
          type: "box",
          width: scaled(0.24),
          height: scaled(0.2),
          depth: scaled(0.095),
        },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { x: scaled(0.06), y: scaled(0.9) } },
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
