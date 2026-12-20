import type { IAutoMovieModelDeclaration, IAutoMovieModelDraw } from "@automovie/interface";
import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { declareElevatorCall } from "./declareElevatorCall";

/** A landing call station with the middle of its back at the origin. */
export function createElevatorCallPlate(
  params: AutoMovieArchetypeElevator.IParams,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeElevator.Dimension>,
): IAutoMovieModelDeclaration<"call", AutoMovieArchetypeElevator.Dimension> {
  const call = declareElevatorCall({ part: null });
  return {
    type: "model",
    location: params.location,
    id: "call-plate",
    name: "lift call plate",
    draw,
    ...declareBoxes<AutoMovieArchetypeElevator.Dimension>([call.row]),
    joints: [call.joint],
    physics: null,
  };
}
