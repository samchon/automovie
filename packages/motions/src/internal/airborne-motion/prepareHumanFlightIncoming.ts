import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import type { FlightIncomingPoint } from "./FlightIncomingPoint";
import type { IFlightIncoming } from "./IFlightIncoming";
import { flightIncomingUnsupported } from "./flightIncomingUnsupported";

/** Resolve a displayed splice from the tracks active on its incoming side. */
export function prepareHumanFlightIncoming(
  context: IAutoMovieMotionHumanActionContext,
  time: number,
): IAutoMovieResult<IFlightIncoming, IAutoMovieMotionError, null> {
  let latest: number = 0;
  let active: boolean = false;
  const opened: number = time + Number.EPSILON * Math.max(1, Math.abs(time));
  const beneath: IAutoMovieMotionHumanPreparedPart[] = (context.beneath ?? []).map(
    (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart => ({
      ...part,
      tracks: part.tracks.flatMap(
        (track: IAutoMovieMotionHumanPreparedTrack): IAutoMovieMotionHumanPreparedTrack[] => {
          if (track.start >= time || track.end < time || track.start >= track.end) return [];
          latest = Math.max(latest, track.start);
          active = true;
          return [track.end === time ? { ...track, end: opened } : track];
        },
      ),
    }),
  );
  const read: (t: number) => IAutoMovieMotionHumanPosture = prepareHumanBeneath(
    { ...context, beneath },
  );
  const posture: IAutoMovieMotionHumanPosture = read(time);
  if (!active) {
    if (time !== context.entry.time - context.offset)
      return flightIncomingUnsupported(time, context.offset + time, posture.root);
    return { success: true, value: { posture, motion: undefined } };
  }
  // The quadratic one-sided difference used by readHumanEntry keeps the
  // exact tangent of a ballistic root. Stay inside the incoming display.
  const step: number = Math.min(0.0001, (time - latest) / 3);
  if (time - step === time || time - 2 * step === time - step)
    return flightIncomingUnsupported(time, context.offset + time, posture.root);
  return { success: true, value: {
    posture,
    motion: (point: FlightIncomingPoint): IAutoMovieVector3 => {
      const end: IAutoMovieVector3 = point(posture);
      const prior: IAutoMovieVector3 = point(read(time - step));
      const start: IAutoMovieVector3 = point(read(time - 2 * step));
      const inverse: number = 0.5 / step;
      function rate(axis: keyof IAutoMovieVector3): number {
        return (3 * (end[axis] - prior[axis]) - (prior[axis] - start[axis])) * inverse;
      }
      return { x: rate("x"), y: rate("y"), z: rate("z") };
    },
  } };
}
