import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeSaloonDoor } from "../../models/architecture/building/AutoMovieArchetypeSaloonDoor";
import { SALOON_DOOR_SWING } from "./SALOON_DOOR_SWING";

/** Two leaves that meet mid-opening, each on its own double-acting hinge. */
export function declareSaloonDoor(
  params: AutoMovieArchetypeSaloonDoor.IParams,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeSaloonDoor.Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSaloonDoor.Affordance,
  AutoMovieArchetypeSaloonDoor.Dimension
> {
  const { id = "saloonDoor", location, size } = params;
  const opening = { dimension: "opening" } as const;
  const height = { dimension: "height" } as const;
  const thickness = { dimension: "thickness" } as const;
  const gap = { dimension: "gap" } as const;
  const mass = { dimension: "mass" } as const;
  const half = { operator: "*", left: 0.5, right: opening } as const;
  const leaves = [
    { part: "leaf-left", hinge: "leftLeaf", push: "leftPush", sign: 1, jamb: "max" },
    { part: "leaf-right", hinge: "rightLeaf", push: "rightPush", sign: -1, jamb: "min" },
  ] as const;
  return {
    type: "model",
    id,
    location,
    name: size === undefined ? "saloon doors" : `saloon doors for a ${size} opening`,
    draw,
    parts: leaves.map(({ part }) => ({
      id: part,
      color: "#8a5a2b",
      shape: { type: "box", width: half, height, depth: thickness },
    })),
    connections: leaves.map(({ part, sign, jamb }) => ({
      parent: {
        part: null,
        offset: {
          x: { operator: "*", left: sign * 0.5, right: opening },
          y: gap,
        },
      },
      child: { part, align: { x: jamb, y: "min" } },
    })),
    joints: leaves.map(({ part, hinge, sign, jamb }) => ({
      id: hinge,
      kind: "hinge",
      at: {
        part,
        align: { x: jamb, z: "max" },
        facing: {
          out: { x: 0, y: sign, z: 0 },
          along: { x: -sign, y: 0, z: 0 },
        },
      },
      travel: SALOON_DOOR_SWING,
      reverse: SALOON_DOOR_SWING,
      carries: [part],
      rides: null,
    })),
    sites: [
      ...leaves.map(({ part, push }) => ({
        id: push,
        kind: "surface" as const,
        at: {
          part,
          align: { z: "max" as const },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: half,
        depth: height,
      })),
      {
        id: "passage",
        kind: "aperture",
        at: { part: null },
        width: opening,
        height: { operator: "+", left: gap, right: height },
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
