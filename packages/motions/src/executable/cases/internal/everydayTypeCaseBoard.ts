import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type {
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rigidCaptureProp } from "./rigidCaptureProp";

/**
 * A keyboard as a prop: a home row contact at its origin and a key field of
 * authored width, the prop placed there and turned so its `+Z` side, where a
 * typist sits, faces the typist at the origin facing `+Z`.
 */
export function everydayTypeCaseBoard(
  at: IAutoMovieVector3,
  width: number,
): IAutoMovieMotionPerformance.IProp {
  const location = {
    file: "packages/motions/src/executable/cases/internal/everydayTypeCaseBoard.ts",
    line: 18,
    column: 3,
  };
  return rigidCaptureProp(
    {
      id: "keyboard",
      location,
      frame: { position: at, rotation: { x: 0, y: 1, z: 0, w: 0 } },
      points: {},
      fixed: true,
    },
    "typing-keyboard",
    { mass: 0, centerOfMass: null, restitution: 0 },
    [],
    [
      {
        id: "homeRow",
        kind: "surface",
        frame: AutoMovieGeometryTransform.identity(),
        extent: null,
      },
      {
        id: "keys",
        kind: "surface",
        frame: AutoMovieGeometryTransform.identity(),
        extent: null,
        width,
      },
    ],
  );
}
