import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { quantity } from "../authored-measures/quantity";
import { declareElevatorButton } from "./declareElevatorButton";

/**
 * A landing call station: a faceplate whose back is centred on a wall's face, and the
 * button in it.
 */
export function declareElevatorCall(
  at: IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection["parent"], Dimension>,
): ReturnType<typeof declareElevatorButton> {
  return declareElevatorButton({
    plate: "call-station",
    key: "call-key",
    at,
    out: 1,
    width: quantity("stationWidth"),
    height: quantity("stationHeight"),
    depth: quantity("stationDepth"),
    button: quantity("callButton"),
    travel: quantity("callTravel"),
  });
}

type Dimension = AutoMovieArchetypeElevator.Dimension;
