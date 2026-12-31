import type { IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingPath, IAutoMovieStagingRotation, IAutoMovieVector3 } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { LEVEL } from "../../../internal/statement/LEVEL";
import { onPart } from "../../../internal/statement/onPart";

/**
 * A thing passes places at stated seconds or named moments and keeps an attitude there.
 * The path is called `<thing> goes`.
 *
 * Two marks at one place say that it stands there between them.
 *
 * @param inside The frame in whose axes places and attitudes are stated.
 * @param led The frame of the thing that goes over the places. Its own one when absent.
 */
export function goesWay(thing: string, inside: IAutoMovieFrameReference, marks: readonly [goesWay.Mark, goesWay.Mark, ...goesWay.Mark[]], led: IAutoMovieFrameReference = onPart(thing)): IAutoMovieStagingPath {
  const when = (time: number | IAutoMovieInstantReference) => typeof time === "number" ? at(STAGE_START.id, time) : time;
  return {
    type: "path", id: `${thing} goes`, location: here(), during: during(when(marks[0].at), when(marks.at(-1)!.at)), pace: { type: "keyed" },
    course: {
      type: "points", frame: led, in: inside,
      points: marks.map(({ at: seconds, place, speed }) => ({ place, at: when(seconds), ...(speed === undefined ? {} : { velocity: { x: 0, y: 0, z: speed } }) })),
      attitude: {
        type: "keyed",
        keys: marks.every(({ turned = LEVEL }) => turned === LEVEL)
          ? [{ at: when(marks[0].at), rotation: LEVEL }]
          : marks.map(({ at: seconds, turned = LEVEL }) => ({ at: when(seconds), rotation: turned })),
      },
    },
  };
}
export namespace goesWay {
  export type Mark = IMark<number | IAutoMovieInstantReference>;

  /** Where the thing is at a second or at a moment of another act. */
  export interface IMark<When extends number | IAutoMovieInstantReference = number> {
    /** Seconds since the staging began or a reference to its clock. */
    readonly at: When;

    /** Metres. */
    readonly place: IAutoMovieVector3;

    /** Its attitude, level when absent. */
    readonly turned?: IAutoMovieStagingRotation;

    /** Metres per second along `+Z` there. It follows from the neighbours when absent. */
    readonly speed?: number;
  }
}
