import type { IBeats } from "./IBeats";
import { danceGrooveSetupEnd } from "./danceGrooveSetupEnd";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";

/**
 * Prepare the two phase boundaries once for all posture reads.
 * Parameter beats: The dance's beats.
 * Parameter end: The dance's last second.
 * Returns: The envelope at a second `t`, 0 to 1.
 */
export function prepareDanceGrooveEnvelope(beats: IBeats, end: number): (t: number) => number {
  const rise: number = danceGrooveSetupEnd(beats);
  const fall: number = Math.max(rise, beats.at(beats.count));
  const rising: (value: number) => number =
    AutoMovieMotionHumanPhases.prepareProgress({ from: 0, to: rise });
  const falling: (value: number) => number =
    AutoMovieMotionHumanPhases.prepareProgress({ from: fall, to: end });
  return (t: number): number => {
    if (t <= rise) return rising(t);
    if (t >= fall) return 1 - falling(t);
    return 1;
  };
}
