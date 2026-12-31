import type { IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { E } from "./E";
import { identityFrame } from "./identityFrame";
import { mkPort } from "./mkPort";
import { sharedMatter } from "./sharedMatter";

/** Build a lofted slab along Z stations with `[near, far]` X and `[low, high]` Y bounds. */
export function slabAlongLeaf(
  material: AutoMovieArchetypeMatter.Kind,
  color: string,
  stations: readonly Readonly<{
    readonly z: E;
    readonly x: readonly [E, E];
    readonly y: readonly [E, E];
  }>[],
  drawing?: IAutoMoviePartLeaf["drawing"],
): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      ...sharedMatter(material, color),
      shape: {
        type: "loft",
        outer: stations.map(({ z, x: [near, far], y: [low, high] }) => [
          { x: near, y: low, z },
          { x: far, y: low, z },
          { x: far, y: high, z },
          { x: near, y: high, z },
        ]),
      },
    },
    ports: { base: mkPort(identityFrame()) },
    ...(drawing === undefined ? {} : { drawing }),
  });
}
