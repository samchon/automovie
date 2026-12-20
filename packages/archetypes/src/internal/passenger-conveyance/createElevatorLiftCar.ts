import type { IAutoMovieModelDeclaration, IAutoMovieModelDraw } from "@automovie/interface";
import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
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
  params: AutoMovieArchetypeElevator.IParams,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeElevator.Dimension>,
): IAutoMovieModelDeclaration<"entrance" | "floor" | "sill" | "leftDoor" | "rightDoor", AutoMovieArchetypeElevator.Dimension> {
  const cab = declareElevatorCab(params.wall);
  const leaves = declareElevatorLeaves(params.leaf, { side: "min", z: 0 });
  return {
    type: "model",
    location: params.location,
    id: "car",
    name: "lift car",
    draw,
    ...declareBoxes<AutoMovieArchetypeElevator.Dimension>([...cab.rows, ...leaves.rows]),
    joints: leaves.joints,
    sites: [
      ...cab.sites,
      {
        id: "sill",
        kind: "surface",
        at: { part: "floor", align: { y: "max" } },
        width: { dimension: "door" },
        depth: { dimension: "depth" },
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "composite", acoustic: "metal" },
  };
}
