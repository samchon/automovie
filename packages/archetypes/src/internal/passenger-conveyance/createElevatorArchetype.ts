import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { declareElevatorCab } from "./declareElevatorCab";
import { declareElevatorCall } from "./declareElevatorCall";
import { declareElevatorLeaves } from "./declareElevatorLeaves";
import { drawElevator } from "./drawElevator";

/** A passenger lift's car at a landing, with a centre-opening door. */
export function createElevatorArchetype(
  params: AutoMovieArchetypeElevator.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeElevator.Affordance,
  AutoMovieArchetypeElevator.Dimension
> {
  const dimensions = drawElevator(params, seed);
  if (!dimensions.success) return dimensions;
  const { car, doorway } = dimensions.value.choices;
  const d = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeElevator.Dimension, number>
  >;
  const cab = declareElevatorCab(d);
  const leaves = declareElevatorLeaves(d, { side: "min", z: 0 });
  // Midway across the +X return: no source places it.
  const call = declareElevatorCall({
    part: "return-left",
    align: { y: "min", z: "max" },
    offset: { y: d.callHeight },
  });
  return AutoMovieArchetype.compile({
    id: params.id,
    name: `lift car ${car} mm, door ${doorway} mm`,
    dimensions: dimensions.value,
    ...declareBoxes([...cab.rows, ...leaves.rows, call.row]),
    joints: [...leaves.joints, call.joint],
    sites: cab.sites,
    physics: { mass: d.mass, material: "composite", acoustic: "metal" },
  });
}
