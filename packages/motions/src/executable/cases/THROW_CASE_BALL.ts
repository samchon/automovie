import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { rigidCaptureProp } from "./internal/rigidCaptureProp";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/THROW_CASE_BALL.ts", line: 24, column: 14,
};
const origin: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** The same local sphere supplies collision geometry and the capture. */
export const THROW_CASE_SPHERE: IAutoMoviePhysicalShapeSphere = {
  id: "ball", kind: "sphere", material: "rubber", transform: origin, radius: 0.085,
};

/** A 290 g rubber ball held at its centre in the thrower's right hand. */
export const THROW_CASE_BALL: IAutoMovieMotionPerformance.IProp = rigidCaptureProp(
  {
    id: "ball", location, frame: origin, points: {},
    held: { subject: "a", side: "right", site: "grip" },
  },
  "throw-ball",
  { mass: 0.29, centerOfMass: null, restitution: 0.6 },
  [THROW_CASE_SPHERE],
  [{
    id: "grip", kind: "handle", grip: "power",
    aperture: 2 * THROW_CASE_SPHERE.radius, extent: null,
    frame: AutoMovieGeometryTransform.identity(),
  }],
);
