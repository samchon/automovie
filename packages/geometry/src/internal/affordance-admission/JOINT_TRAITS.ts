import type { IAutoMovieModelJointTravel } from "@automovie/interface";

import type { IJointTraits } from "./IJointTraits";

/**
 * How each named joint moves. The names are words for authors, and this is the one place
 * that gives them a meaning. A slide or a turn about any other axis is a `slider` or a
 * `hinge` whose frame is turned.
 */
export const JOINT_TRAITS: Readonly<Record<IAutoMovieModelJointTravel["kind"], IJointTraits>> = {
  hinge: { turns: true, way: { x: 0, y: 1, z: 0 }, endless: false, alike: false },
  slider: { turns: false, way: { x: 1, y: 0, z: 0 }, endless: false, alike: false },
  knob: { turns: true, way: { x: 0, y: 1, z: 0 }, endless: false, alike: false },
  button: { turns: false, way: { x: 0, y: -1, z: 0 }, endless: false, alike: false },
  trigger: { turns: false, way: { x: 0, y: -1, z: 0 }, endless: false, alike: false },
  crank: { turns: true, way: { x: 0, y: 1, z: 0 }, endless: true, alike: false },
  wheel: { turns: true, way: { x: 0, y: 1, z: 0 }, endless: false, alike: true },
  pedal: { turns: false, way: { x: 0, y: -1, z: 0 }, endless: false, alike: false },
};
