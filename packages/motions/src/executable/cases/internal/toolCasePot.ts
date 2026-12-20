import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rigidCaptureProp } from "./rigidCaptureProp";
import { toolCaseContact } from "./toolCaseContact";

/*
 * A pot standing on a counter: a 0.24 m wide, 0.2 m deep vessel whose `inside`
 * floor and `rim` are the contacts `createVessel` declares.
 */
export function toolCasePot(at: IAutoMovieVector3): IAutoMovieMotionPerformance.IProp {
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const x: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const location = {
    file: "packages/motions/src/executable/cases/internal/toolCasePot.ts",
    line: 17,
    column: 3,
  };
  return rigidCaptureProp(
    {
      id: "pot",
      location,
      frame: { position: at, rotation: AutoMovieGeometryQuaternion.identity() },
      points: {},
      fixed: true,
    },
    "tool-pot",
    { mass: 0, centerOfMass: null, restitution: 0 },
    [],
    [
      toolCaseContact("rim", "surface", { x: 0, y: 0.2, z: 0 }, up, x, {
        width: 0.24,
        depth: 0.24,
      }),
      toolCaseContact("inside", "surface", { x: 0, y: 0.005, z: 0 }, up, x, {
        width: 0.23,
        depth: 0.23,
      }),
    ],
  );
}
