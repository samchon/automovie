import {
  AutoMovieMotionAttention,
  AutoMovieMotionGesture,
} from "@automovie/motions";

import { adult, MAN, WOMAN } from "./adult";
import { frame, moment } from "./frame";
import { type IStaged, stage, START, UNSTATED } from "./stage";
import { ahead, stands, walks } from "./walks";

/**
 * A template-first greeting composing walk, attention, and gesture templates.
 *
 * Ana walks up to Ben, Ben turns eyes and head to notice her mid-walk, and Ana
 * gives a short nod once she stops.
 */
export function greetingBeat(): IStaged {
  return stage({
    id: "greetingBeat",
    people: [
      { human: adult("ana", WOMAN), at: { x: 0, z: 0, facing: 0 } },
      { human: adult("ben", MAN), at: { x: 0, z: 2.2, facing: 180 } },
    ],
    things: [],
    statements: [
      stands("ben", null),
      walks({
        id: "approaches",
        person: "ana",
        from: START,
        places: ahead({ x: 0, z: 0, facing: 0 }, 1.2, 3),
        seconds: 0.6,
        first: "left",
        arms: { swings: 0.25 },
      }),
      AutoMovieMotionAttention.attend({
        id: "notices",
        body: "ben",
        from: moment("approaches/land1"),
        toward: frame("ana", "head"),
        arrives: 0.25,
        follows: 0.2,
        lasts: null,
      }),
      AutoMovieMotionGesture.gesture({
        id: "nods",
        from: moment("approaches/end"),
        strokes: [
          {
            arrives: 0.25,
            lasts: 0.2,
            places: [],
            shape: [
              {
                coordinate: { body: "ana", of: "head", axis: "flexion" },
                value: 12,
              },
              {
                coordinate: { body: "ana", of: "neck", axis: "flexion" },
                value: 6,
              },
            ],
            shakes: [],
          },
        ],
        aims: [],
        returns: [],
        stance: UNSTATED,
      }),
    ],
    end: moment("nods/end", 0.3),
  });
}
