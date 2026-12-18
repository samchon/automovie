import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelJoint } from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { ELEVATOR_LEAF } from "./ELEVATOR_LEAF";

/**
 * The two leaves of a centre-opening lift door, closed, each sliding out toward
 * its own side by half the clear width.
 *
 * @param d The lift's dimensions.
 * @param face Which face of the leaves lies in a plane, and its height along
 *   `+Z`, metres.
 */
export function declareElevatorLeaves(
  d: Readonly<Record<"door" | "doorHeight", number>>,
  face: { side: "min" | "max"; z: number },
): {
  rows: IBoxRow[];
  joints: IAutoMovieModelJoint<
    Extract<AutoMovieArchetypeElevator.Affordance, "leftDoor" | "rightDoor">
  >[];
} {
  const half: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { door: 1 } }] },
    { door: d.door },
  );
  const sides = [
    ["leftDoor", 1, "min"],
    ["rightDoor", -1, "max"],
  ] as const;
  return {
    rows: sides.map(
      ([id, , inner]): IBoxRow => ({
        id: `${id}-leaf`,
        size: [half, d.doorHeight, ELEVATOR_LEAF],
        on: { part: null, offset: { z: face.z } },
        by: { x: inner, y: "min", z: face.side },
        color: "#c3c8cd",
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
