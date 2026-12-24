import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { ELEVATOR_COLORS } from "./ELEVATOR_COLORS";
import { declareElevatorLeaves } from "./declareElevatorLeaves";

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
  const frame = quantity<AutoMovieArchetypeElevator.Dimension>("frame");
  const { doors: color } = { ...ELEVATOR_COLORS, ...params.colors };
  const leaves = declareElevatorLeaves(
    params.leaf,
    { side: "max", z: -params.wall / 2 },
    color,
  );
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
          sum({ dimension: "door" }, scaled(2, frame)),
          frame,
          params.wall,
        ],
        on: { part: null, offset: { y: { dimension: "doorHeight" } } },
        by: { y: "min" },
        color,
      },
      ...(
        [
          ["left", 1, "min"],
          ["right", -1, "max"],
        ] as const
      ).map(
        (
          [side, sign, inner],
        ): IAutoMovieModelDeclaration.IBind<IBoxRow, AutoMovieArchetypeElevator.Dimension> => ({
          id: `jamb-${side}`,
          size: [frame, { dimension: "doorHeight" }, params.wall],
          on: { part: null, offset: { x: { operator: "*", left: sign * 0.5, right: { dimension: "door" } } } },
          by: { x: inner, y: "min" },
          color,
        }),
      ),
      ...leaves.rows,
    ]),
    joints: leaves.joints,
    sites: touching([
      {
        id: "entrance",
        at: { part: null },
        width: { dimension: "door" },
        height: { dimension: "doorHeight" },
      },
    ]),
    physics: null,
  };
}
