import type { IAutoMovieStagingGroup } from "@automovie/interface";
import {
  AutoMovieMotionExpression,
  AutoMovieMotionPosture,
} from "@automovie/motions";

import { START } from "./stage";

/** Seconds in which the lids shut, stay shut and open. Chosen: they shut faster than they open. */
const BLINK = { count: 1, gap: 0, close: 0.08, dwell: 0.05, open: 0.15 } as const;

/**
 * What goes on beneath every act: the chest breathes, and the eyes blink.
 *
 * Chosen for a person at rest: a breath takes four seconds and moves the chest by one
 * degree.
 *
 * @param blinks Seconds of the staging at which the lids begin to shut, unevenly, and not
 *   while the lids do something else. People blink about 17 times a minute at rest, 26 times
 *   as they talk and 4.5 times as they read (the means of Bentivoglio et al. 1997,
 *   doi:10.1002/mds.870120629).
 */
export function lives(
  person: string,
  blinks: readonly number[],
): readonly IAutoMovieStagingGroup[] {
  return [
    AutoMovieMotionPosture.layOver({
      id: `${person}Breathes`,
      from: START,
      on: [
        {
          type: "coordinate",
          coordinate: { body: person, of: "chest", axis: "flexion" },
          factor: -1,
        },
      ],
      law: { type: "wave", period: 4, sines: [{ amplitude: 1, phase: 0 }] },
      ramp: 1,
      lasts: null,
    }),
    ...blinks.map((second, index) =>
      AutoMovieMotionExpression.blink({
        id: `${person}Blinks${index}`,
        body: person,
        from: { ...START, offset: second },
        blinks: BLINK,
      }),
    ),
  ];
}
