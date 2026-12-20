import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/THROW_CASE_BALL.ts", line: 22, column: 14,
};
const origin: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** The same local sphere supplies collision geometry and the capture. */
export const THROW_CASE_SPHERE: IAutoMoviePhysicalShapeSphere = {
  id: "ball", kind: "sphere", material: "rubber", transform: origin, radius: 0.085,
};

/** A 290 g rubber ball held at its centre in the thrower's right hand. */
export const THROW_CASE_BALL: IAutoMovieMotionPerformance.IProp = {
  id: "ball", location, frame: origin, points: {},
  held: { subject: "a", side: "right", site: "grip" },
  subject: {
    type: "supplied-model", id: "throw-ball", location,
    source: {
      type: "rig",
      entity: {
        profile: null,
        rig: {
          id: "throw-ball",
          bones: [{
            bone: "ball", parent: null, joint: { type: "fixed" },
            rest: AutoMovieGeometryTransform.identity(),
          }],
        },
        bodies: [{
          link: "ball", parts: [], shapes: [THROW_CASE_SPHERE],
          body: { mass: 0.29, centerOfMass: null, restitution: 0.6 },
        }],
        sites: [{
          id: "grip", link: "ball",
          affordance: {
            id: "grip", kind: "handle", grip: "power",
            aperture: 2 * THROW_CASE_SPHERE.radius, extent: null,
            frame: AutoMovieGeometryTransform.identity(),
          },
        }],
        slots: [], effectors: [],
      },
    },
  },
};
