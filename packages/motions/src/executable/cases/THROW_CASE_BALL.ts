import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { ORIGIN } from "../../internal/reference-frames/ORIGIN";

/**
 * The throw cases' ball: a rubber sphere 85 mm in radius and 0.29 kg, held
 * in the thrower's right hand by its centre.
 */
export const THROW_CASE_BALL: IAutoMovieMotionHumanProp = {
  subject: "ball",
  frame: ORIGIN,
  points: {},
  held: { subject: "a", side: "right", site: "grip" },
  affordances: [
    {
      id: "grip",
      kind: "handle",
      frame: AutoMovieGeometryTransform.identity(),
      extent: null,
      grip: "power",
      aperture: 0.17,
    },
  ],
  shapes: [
    {
      id: "ball",
      kind: "sphere",
      material: "rubber",
      transform: ORIGIN,
      radius: 0.085,
    },
  ],
  body: { mass: 0.29, centerOfMass: null, restitution: 0.6 },
};
