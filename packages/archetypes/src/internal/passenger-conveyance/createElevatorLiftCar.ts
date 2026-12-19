import type { IAutoMovieModelDimensions } from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { declareElevatorCab } from "./declareElevatorCab";
import { declareElevatorLeaves } from "./declareElevatorLeaves";

/**
 * The car that a lift carries between its landings: the stock car without the call
 * station of one landing.
 *
 * Its `sill` is the part of the floor that is as wide as the door, over which a
 * body steps in and out.
 */
export function createElevatorLiftCar(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeElevator.Dimension>,
): AutoMovieArchetype.IConstruction<
  "entrance" | "floor" | "sill" | "leftDoor" | "rightDoor",
  AutoMovieArchetypeElevator.Dimension
> {
  const d = dimensions.values as Readonly<
    Record<AutoMovieArchetypeElevator.Dimension, number>
  >;
  const cab = declareElevatorCab(d);
  const leaves = declareElevatorLeaves(d, { side: "min", z: 0 });
  return AutoMovieArchetype.compile({
    id: "car",
    name: "lift car",
    dimensions,
    ...declareBoxes([...cab.rows, ...leaves.rows]),
    joints: leaves.joints,
    sites: [
      ...cab.sites,
      {
        id: "sill",
        kind: "surface",
        at: { part: "floor", align: { y: "max" } },
        width: d.door,
        depth: d.depth,
      },
    ],
    physics: { mass: d.mass, material: "composite", acoustic: "metal" },
  });
}
