import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";

/**
 * The two leaves of a centre-opening lift door, closed, each sliding out toward
 * its own side by half the clear width.
 *
 * @param leaf Panel thickness in metres.
 * @param face Which face of the leaves lies in a plane, and its height along
 *   `+Z`, metres.
 * @param color The leaves' colour.
 */
export function declareElevatorLeaves(
  leaf: number,
  face: { side: "min" | "max"; z: number },
  color: string,
): {
  rows: IAutoMovieModelDeclaration.IBind<IBoxRow, AutoMovieArchetypeElevator.Dimension>[];
  joints: IAutoMovieModelDeclaration.INode<IAutoMovieModelJoint<"leftDoor" | "rightDoor">, AutoMovieArchetypeElevator.Dimension>[];
} {
  const half = {
    operator: "/",
    left: { dimension: "door" },
    right: 2,
  } as const;
  const sides = [
    ["leftDoor", 1, "min"],
    ["rightDoor", -1, "max"],
  ] as const;
  return {
    rows: sides.map(
      (
        [id, , inner],
      ): IAutoMovieModelDeclaration.IBind<IBoxRow, AutoMovieArchetypeElevator.Dimension> => ({
        id: `${id}-leaf`,
        size: [half, { dimension: "doorHeight" }, leaf],
        on: { part: null, offset: { z: face.z } },
        by: { x: inner, y: "min", z: face.side },
        color,
      }),
    ),
    joints: sides.map(([id, sign]) => ({
      id,
      kind: "slider",
      at: {
        part: `${id}-leaf`,
        align: { z: "max" },
        facing: {
          out: { x: 0, y: 0, z: 1 },
          along: { x: sign, y: 0, z: 0 },
        },
      },
      carries: [`${id}-leaf`],
      rides: null,
      travel: half,
    })),
  };
}
