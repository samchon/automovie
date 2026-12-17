import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeSaloonDoor } from "../../architecture/building/AutoMovieArchetypeSaloonDoor";
import type { ISaloonDoorChoices } from "./ISaloonDoorChoices";
import { SALOON_DOOR_SWING } from "./SALOON_DOOR_SWING";

/** Two leaves that meet mid-opening, each on its own double-acting hinge. */
export function declareSaloonDoor(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeSaloonDoor.Dimension,
    ISaloonDoorChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSaloonDoor.Affordance,
  AutoMovieArchetypeSaloonDoor.Dimension
> {
  const { opening, height, thickness, gap, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeSaloonDoor.Dimension, number>
    >;
  const half: number = opening / 2;
  const leaves = [
    { part: "leaf-left", hinge: "leftLeaf", push: "leftPush", sign: 1, jamb: "max" },
    { part: "leaf-right", hinge: "rightLeaf", push: "rightPush", sign: -1, jamb: "min" },
  ] as const;
  return {
    id,
    name: `saloon doors for a ${dimensions.choices.size} opening`,
    dimensions,
    parts: leaves.map(({ part }) => ({
      id: part,
      color: "#8a5a2b",
      shape: { type: "box", width: half, height, depth: thickness },
    })),
    connections: leaves.map(({ part, sign, jamb }) => ({
      parent: { part: null, offset: { x: sign * half, y: gap } },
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
        height: gap + height,
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
