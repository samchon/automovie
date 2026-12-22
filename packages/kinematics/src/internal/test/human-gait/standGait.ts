import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IGaitStance } from "../../human-gait/IGaitStance";
import { placeLevel } from "../../human-gait/placeLevel";
import { GAIT_BODY } from "./GAIT_BODY";

/** Stand the test body at rest on both soles about a floor point. */
export function standGait(at: IAutoMovieVector3 = { x: 0, y: 0, z: 0 }, heading: number = 0): IGaitStance {
  const half: number = GAIT_BODY.spacing / 2;
  return {
    root: { position: placeLevel(at, heading, GAIT_BODY.root).position, heading },
    feet: {
      left: { ...placeLevel(at, heading, { x: half, y: 0, z: 0 }), rotation: placeLevel(at, heading + GAIT_BODY.toeOut, at).rotation },
      right: { ...placeLevel(at, heading, { x: -half, y: 0, z: 0 }), rotation: placeLevel(at, heading - GAIT_BODY.toeOut, at).rotation },
    },
  };
}
