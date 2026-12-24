import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { ELEVATOR_COLORS } from "./ELEVATOR_COLORS";
import { declareElevatorCall } from "./declareElevatorCall";

/** A landing call station with the middle of its back at the origin. */
export function createElevatorCallPlate(
  params: AutoMovieArchetypeElevator.IParams,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeElevator.Dimension>,
): IAutoMovieModelDeclaration<"call", AutoMovieArchetypeElevator.Dimension> {
  const { parts, connections, joint } = declareElevatorCall(
    { part: null },
    { ...ELEVATOR_COLORS, ...params.colors },
  );
  return {
    type: "model",
    location: params.location,
    id: "call-plate",
    name: "lift call plate",
    draw,
    parts,
    connections,
    joints: [{ ...joint, id: "call" }],
    physics: null,
  };
}
