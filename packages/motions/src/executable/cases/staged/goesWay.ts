import type { IAutoMovieFrameReference, IAutoMovieStagingPath, IAutoMovieStagingRotation, IAutoMovieVector3 } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { LEVEL } from "../../../internal/statement/LEVEL";
import { onPart } from "../../../internal/statement/onPart";

/**
 * A thing goes over places at stated seconds and keeps an attitude there: the path `<thing> goes`.
 *
 * Two marks at one place say that it stands there between them.
 *
 * @param inside The frame in whose axes places and attitudes are stated.
 * @param led The frame of the thing that goes over the places. Its own one when absent.
 */
export function goesWay(thing: string, inside: IAutoMovieFrameReference, marks: readonly [goesWay.IMark, goesWay.IMark, ...goesWay.IMark[]], led: IAutoMovieFrameReference = onPart(thing)): IAutoMovieStagingPath {
  const when = (seconds: number) => at(STAGE_START.id, seconds);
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
  /** Where the thing is at a second. */
  export interface IMark {
    /** Seconds since the staging began. */
    readonly at: number;

    /** Metres. */
    readonly place: IAutoMovieVector3;

    /** Its attitude, level when absent. */
    readonly turned?: IAutoMovieStagingRotation;

    /** Metres per second along `+Z` there. It follows from the neighbours when absent. */
    readonly speed?: number;
  }
}
