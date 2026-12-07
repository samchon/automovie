import { AutoMovieEngineViewSection } from "@automovie/engine";
import type {
  IAutoMovieHumanHeadNeckCurves,
  IAutoMovieHumanTrunkConnection,
} from "@automovie/interface";

import type { HumanTrunkConnectionScalar } from "./HumanTrunkConnectionScalar";

/**
 * Direct normal-cylinder boundary, including the valid zero-height plane
 * case; no lower radius or interval is invented.
 */
export function humanTrunkConnectionNormal(
  definition: IAutoMovieHumanHeadNeckCurves.IDefinition,
): IAutoMovieHumanTrunkConnection.IDefinition {
  const y: number = definition.band[1];
  const x: number =
    definition.planeOrigin[0] +
    definition.slope * (y - definition.planeOrigin[1]);
  return {
    boundary: {
      y,
      frame: { origin: [x, y, 0], u: [1, 0, 0], v: [0, 0, 1] },
      frameSlopes: {
        origin: [definition.slope, 1, 0],
        u: [0, 0, 0],
        v: [0, 0, 0],
      },
      frameCurvatures: { origin: [0, 0, 0], u: [0, 0, 0], v: [0, 0, 0] },
    },
    field: {
      kind: "native",
      inputs: {
        extents: definition.extents.map(
          (value: number): HumanTrunkConnectionScalar => [value, 0, 0],
        ),
        shoulders: definition.extents.map(
          (): HumanTrunkConnectionScalar => [
            AutoMovieEngineViewSection.ELLIPSE,
            0,
            0,
          ],
        ),
      },
    },
  };
}
