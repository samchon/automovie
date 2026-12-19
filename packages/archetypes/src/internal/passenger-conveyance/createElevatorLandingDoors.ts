import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelDimensions } from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { ELEVATOR_DOOR_FRAME } from "./ELEVATOR_DOOR_FRAME";
import { ELEVATOR_WALL } from "./ELEVATOR_WALL";
import { declareElevatorLeaves } from "./declareElevatorLeaves";

const STEEL = { color: "#c3c8cd" };

/**
 * The doors of one landing of a lift: a frame as deep as the shaft's wall, and two
 * leaves that slide apart behind it.
 *
 * The origin lies at the middle of the frame's foot on the wall's centre line, and
 * `+Z` points to the landing.
 */
export function createElevatorLandingDoors(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeElevator.Dimension>,
): AutoMovieArchetype.IAdmission<
  AutoMovieArchetype<
    "entrance" | "leftDoor" | "rightDoor",
    AutoMovieArchetypeElevator.Dimension,
    null
  >
> {
  const d = dimensions.values as Readonly<
    Record<AutoMovieArchetypeElevator.Dimension, number>
  >;
  const leaves = declareElevatorLeaves(d, {
    side: "max",
    z: -ELEVATOR_WALL / 2,
  });
  const law = (factor: number, constant: number = 0): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { door: 1 } }, { factor: constant }] },
      { door: d.door },
    );
  return AutoMovieArchetype.compile<
    "entrance" | "leftDoor" | "rightDoor",
    AutoMovieArchetypeElevator.Dimension,
    null
  >({
    id: "landing-doors",
    name: "lift landing doors",
    dimensions,
    ...declareBoxes([
      {
        id: "head",
        size: [
          law(1, 2 * ELEVATOR_DOOR_FRAME),
          ELEVATOR_DOOR_FRAME,
          ELEVATOR_WALL,
        ],
        on: { part: null, offset: { y: d.doorHeight } },
        by: { y: "min" },
        ...STEEL,
      },
      ...(
        [
          ["left", 1, "min"],
          ["right", -1, "max"],
        ] as const
      ).map(
        ([side, sign, inner]): IBoxRow => ({
          id: `jamb-${side}`,
          size: [ELEVATOR_DOOR_FRAME, d.doorHeight, ELEVATOR_WALL],
          on: { part: null, offset: { x: law(sign * 0.5) } },
          by: { x: inner, y: "min" },
          ...STEEL,
        }),
      ),
      ...leaves.rows,
    ]),
    joints: leaves.joints,
    sites: [
      {
        id: "entrance",
        kind: "aperture",
        at: { part: null },
        width: d.door,
        height: d.doorHeight,
      },
    ],
    physics: null,
  });
}
