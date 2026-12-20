import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { IBoxRow } from "../vehicle-structures/IBoxRow";

/**
 * A landing call station's faceplate, metres: KONE KSS 280's landing call
 * station, 58 wide, 180 high and 15 thick
 * (https://www.kone.com.au/Images/KONE%20KSS280%20Signalisation_tcm46-17878.pdf).
 */
const STATION: readonly [number, number, number] = [0.058, 0.18, 0.015];

/** A landing call station whose back is centred on a wall's face. */
export function declareElevatorCall(on: IAutoMovieModelDeclaration.IBind<IBoxRow["on"], "callHeight">): {
  row: IAutoMovieModelDeclaration.IBind<IBoxRow, "callHeight">;
  joint: IAutoMovieModelJoint<"call">;
} {
  return {
    row: {
      id: "call-station",
      size: STATION,
      on,
      by: { z: "min" },
      color: "#b9bec4",
    },
    joint: {
      id: "call",
      kind: "button",
      at: {
        part: "call-station",
        align: { z: "max" },
        facing: { out: { x: 0, y: 0, z: 1 } },
      },
      carries: [],
    },
  };
}
