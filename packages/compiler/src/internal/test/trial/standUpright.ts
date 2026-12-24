import type { IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGoal } from "@automovie/interface";

import { goalOnTilt } from "./goalOnTilt";
import { onBody } from "./onBody";
import { TRIAL_LOCATION } from "./TRIAL_LOCATION";

/** The wish that the chest of a person is upright and faces along +Z of a frame at one moment. */
export function standUpright(id: string, at: IAutoMovieInstantReference, body: string, along: IAutoMovieFrameReference): readonly IAutoMovieStagingGoal[] {
  return [
    goalOnTilt(`${id}Upright`, { type: "moment", at }, onBody(body, "chest"), { x: 0, y: 1, z: 0 }, { least: 0, most: 5 }),
    {
      type: "goal", id: `${id}Faces`, location: TRIAL_LOCATION, when: { type: "moment", at },
      aim: {
        type: "measure", within: { least: -8, most: 8 },
        measure: { type: "angle", a: along, axisA: { x: 0, y: 0, z: 1 }, b: onBody(body, "chest"), axisB: { x: 0, y: 0, z: 1 }, about: { x: 0, y: 1, z: 0 } },
      },
    },
  ];
}
