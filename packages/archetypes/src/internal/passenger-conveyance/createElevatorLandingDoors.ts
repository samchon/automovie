import type { IAutoMovieModelDeclaration, IAutoMovieModelDraw } from "@automovie/interface";
import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { ELEVATOR_DOOR_FRAME } from "./ELEVATOR_DOOR_FRAME";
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
  params: AutoMovieArchetypeElevator.IParams,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeElevator.Dimension>,
): IAutoMovieModelDeclaration<"entrance" | "leftDoor" | "rightDoor", AutoMovieArchetypeElevator.Dimension> {
  const leaves = declareElevatorLeaves(params.leaf, {
    side: "max",
    z: -params.wall / 2,
  });
  return {
    type: "model",
    location: params.location,
    id: "landing-doors",
    name: "lift landing doors",
    draw,
    ...declareBoxes<AutoMovieArchetypeElevator.Dimension>([
      {
        id: "head",
        size: [
          { operator: "+", left: { dimension: "door" }, right: 2 * ELEVATOR_DOOR_FRAME },
          ELEVATOR_DOOR_FRAME,
          params.wall,
        ],
        on: { part: null, offset: { y: { dimension: "doorHeight" } } },
        by: { y: "min" },
        ...STEEL,
      },
      ...(
        [
          ["left", 1, "min"],
          ["right", -1, "max"],
        ] as const
      ).map(
        ([side, sign, inner]): IAutoMovieModelDeclaration.IBind<IBoxRow, AutoMovieArchetypeElevator.Dimension> => ({
          id: `jamb-${side}`,
          size: [ELEVATOR_DOOR_FRAME, { dimension: "doorHeight" }, params.wall],
          on: { part: null, offset: { x: { operator: "*", left: sign * 0.5, right: { dimension: "door" } } } },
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
        width: { dimension: "door" },
        height: { dimension: "doorHeight" },
      },
    ],
    physics: null,
  };
}
