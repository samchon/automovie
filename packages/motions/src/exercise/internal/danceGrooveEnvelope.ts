import type { IAutoMovieMotionHumanDanceBeats } from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";

/*
 * A groove's envelope over a dance: rising on a minimum-jerk share (Flash and
 * Hogan 1985) from the start to the first beat, full between the first and the
 * last beat, and falling the same way from the last beat to the end.
 * Parameter t: The second.
 * Parameter beats: The dance's beats.
 * Parameter end: The dance's last second.
 * Returns: The envelope, 0 to 1.
 */
export function danceGrooveEnvelope(
  t: number,
  beats: IBeats,
  end: number,
): number {
  return danceGrooveEnvelope.prepare(beats, end)(t);
}

export namespace danceGrooveEnvelope {
  /* At a cue on the entry instant, use the next half-beat to establish the groove. */
  export function setupEnd(beats: IBeats): number {
    const first: number = beats.at(1);
    return first > 0 ? first : beats.at(1.5);
  }

  /* Prepare the two phase boundaries once for all posture reads. */
  export function prepare(
    beats: IBeats,
    end: number,
  ): (seconds: number) => number {
    const rise: number = setupEnd(beats);
    const fall: number = Math.max(rise, beats.at(beats.count));
    return (seconds: number): number => {
      if (seconds <= rise)
        return AutoMovieMotionHumanPhases.progress({
          from: 0,
          to: rise,
          value: seconds,
        });
      if (seconds >= fall)
        return (
          1 -
          AutoMovieMotionHumanPhases.progress({
            from: fall,
            to: end,
            value: seconds,
          })
        );
      return 1;
    };
  }
}

type IBeats = Pick<IAutoMovieMotionHumanDanceBeats, "at" | "count">;
