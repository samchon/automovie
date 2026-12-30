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
import { ELEVATOR_ROUGHNESS } from "./ELEVATOR_ROUGHNESS";
import { declareElevatorLeaves } from "./declareElevatorLeaves";

/**
 * The doors of one landing of a lift: a frame as deep as the shaft's wall, and the
 * leaves that slide behind it as those of the car do.
 *
 * The origin lies at the middle of the frame's foot on the wall's centre line, and
 * `+Z` points to the landing.
 *
 * @param layout The leaves as this landing sees them. Those of the car's front door
 *   when absent.
 */
export function createElevatorLandingDoors(
  params: AutoMovieArchetypeElevator.IParams,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeElevator.Dimension>,
  layout: readonly AutoMovieArchetypeElevator.ILeaf[] | undefined = params.leaves,
): IAutoMovieModelDeclaration<"entrance" | AutoMovieArchetypeElevator.Leaf | AutoMovieArchetypeElevator.RearLeaf, AutoMovieArchetypeElevator.Dimension> {
  const frame = quantity<AutoMovieArchetypeElevator.Dimension>("frame");
  const { doors: color } = { ...ELEVATOR_COLORS, ...params.colors };
  // The door stands in the middle of its own frame, wherever that is in the shaft.
  const leaves = declareElevatorLeaves(
    { leaf: params.leaf, leaves: layout },
    { z: scaled<AutoMovieArchetypeElevator.Dimension>(-0.5, params.wall), into: -1 },
    1,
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
        roughness: ELEVATOR_ROUGHNESS.doors,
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
          on: { part: null, offset: { x: { operator: "*", left: { operator: "*" as const, left: 0.5, right: sign }, right: { dimension: "door" } } } },
          by: { x: inner, y: "min" },
          color,
          roughness: ELEVATOR_ROUGHNESS.doors,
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
