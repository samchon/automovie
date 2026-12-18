import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { IStageWeaponHead } from "./IStageWeaponHead";

/** A block set off toward `+X`, where it strikes. */
export function declareStageHammerHead(height: number): IStageWeaponHead {
  /** A share of the prop's height, in metres. */
  const share = (factor: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { height: 1 } }] },
      { height },
    );
  return {
    shaft: 0.8,
    parts: [
      {
        id: "ornament",
        color: "#968ccc",
        shape: {
          type: "box",
          width: share(0.24),
          height: share(0.2),
          depth: share(0.095),
        },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { x: share(0.06), y: share(0.9) } },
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
