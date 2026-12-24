import type { IAutoMovieRigidTransform, IAutoMovieStaging, IAutoMovieStagingStatement } from "@automovie/interface";

import { GROUND_RIG } from "./GROUND_RIG";
import { SIX_LEGGED_RIG } from "./SIX_LEGGED_RIG";

/** A body with six equal legs on a flat ground, with the statements of a test. */
export function stageSixLegged(statements: readonly IAutoMovieStagingStatement[]): IAutoMovieStaging {
  const location: IAutoMovieStaging["location"] = { file: "six.ts", line: 1, column: 1 };
  const still: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  return {
    type: "staging", id: "six", location, statements,
    tolerance: { distance: 0.005, angle: 0.5, time: 0.001 }, gravity: { x: 0, y: -9.81, z: 0 }, clearance: null,
    bodies: [
      { id: "ground", location, rig: GROUND_RIG, fixed: true, start: { in: { type: "world" }, place: still } },
      { id: "walker", location, rig: SIX_LEGGED_RIG, start: { in: { type: "world" }, place: { ...still, position: { x: 0, y: 0.4, z: 0 } } } },
    ],
  };
}
