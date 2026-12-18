import type { IAutoMovieModelDimensions } from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { declareElevatorCall } from "./declareElevatorCall";

/** A landing call station with the middle of its back at the origin. */
export function createElevatorCallPlate(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeElevator.Dimension>,
): AutoMovieArchetype.IAdmission<
  AutoMovieArchetype<"call", AutoMovieArchetypeElevator.Dimension, null>
> {
  const call = declareElevatorCall({ part: null });
  return AutoMovieArchetype.compile<
    "call",
    AutoMovieArchetypeElevator.Dimension,
    null
  >({
    id: "call-plate",
    name: "lift call plate",
    dimensions,
    ...declareBoxes([call.row]),
    joints: [call.joint],
    physics: null,
  });
}
