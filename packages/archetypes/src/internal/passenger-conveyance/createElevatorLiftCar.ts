import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { touching } from "../contact-surfaces/touching";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { ELEVATOR_COLORS } from "./ELEVATOR_COLORS";
import { declareElevatorCab } from "./declareElevatorCab";
import { declareElevatorPanel } from "./declareElevatorPanel";

/**
 * The car that a lift carries between its landings: the stock car without the call
 * station of one landing.
 *
 * Its `sillEdge` is the part of the floor that is as wide as the door, over which a
 * body steps in and out, at the rear as well where the car has a door there.
 */
export function createElevatorLiftCar(
  params: AutoMovieArchetypeElevator.IParams,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeElevator.Dimension>,
): IAutoMovieModelDeclaration<
  "entrance" | "rearEntrance" | "inside" | "sillEdge" | AutoMovieArchetypeElevator.Leaf | AutoMovieArchetypeElevator.RearLeaf | AutoMovieArchetypeElevator.FloorButton,
  AutoMovieArchetypeElevator.Dimension
> {
  const colors = { ...ELEVATOR_COLORS, ...params.colors };
  const cab = declareElevatorCab(params, colors);
  const boxes = declareBoxes<AutoMovieArchetypeElevator.Dimension>(cab.rows);
  const panel = params.panel === undefined
    ? undefined
    : declareElevatorPanel(params.panel, colors);
  return {
    type: "model",
    location: params.location,
    id: "car",
    name: "lift car",
    draw,
    parts: [...boxes.parts, ...(panel?.parts ?? [])],
    connections: [...boxes.connections, ...(panel?.connections ?? [])],
    joints: cab.joints,
    ...(panel === undefined ? {} : { repeats: panel.repeats }),
    sites: touching([
      ...cab.sites,
      {
        id: "sillEdge",
        at: {
          part: "floor",
          align: { y: "max" },
          offset: { x: params.aside ?? 0 },
        },
        width: { dimension: "door" },
        depth: { dimension: "depth" },
      },
    ]),
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "metal",
    },
  };
}
