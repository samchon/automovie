import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import { endCurve } from "./endCurve";
import { endLoose } from "./endLoose";

/**
 * Leave out of a request what lies behind the second at which its motion ends.
 *
 * An entry counts when it begins before that second, or with the staging. One that reaches
 * over the second ends there. No number of a curve or of a stored state changes, so this
 * motion and every longer one from the same request give the same bits up to that second.
 * The moments and the leaders are still asked of the whole schedule, for the same reason.
 *
 * What lies outside the staging is no part of any motion of it, and stays to be refused.
 */
export function endStagedMotion(
  props: AutoMovieKinematicsMotionWriting.IProps,
  end: number,
): Pick<AutoMovieKinematicsMotionWriting.IProps, "pieces" | "loose" | "events" | "masses"> {
  const [first, last] = [
    props.schedule.seconds[0]!,
    props.schedule.seconds[1]!,
  ];
  if (end === last) return props;
  const counts = (
    { interval: { start } }: { readonly interval: IAutoMovieMotionInterval },
  ): boolean => start < end ||
    start === first;
  const until = (
    { start, end: own }: IAutoMovieMotionInterval,
  ): IAutoMovieMotionInterval => ({
    start,
    end: own < end ? own : end,
  });
  const cut = (curve: IAutoMovieStagedCurve): IAutoMovieStagedCurve =>
    endCurve(curve, end);
  return {
    pieces: props.pieces.filter(counts).map((one) => ({
      ...one,
      interval: until(one.interval),
      place: one.place && cut(one.place),
      attitude: one.attitude && cut(one.attitude),
      coordinates: one.coordinates.map((curve) => curve && cut(curve)),
      ...(one.parted && {
        parted: one.parted
          .filter(
            ({ place: { times } }) => times[0]! < end || times[0] === first,
          )
          .map(({ link, place, attitude }) => ({
            link,
            place: cut(place),
            attitude: cut(attitude),
          })),
      }),
    })),
    loose: props.loose.map(({ body, parts }) => ({
      body,
      parts: parts.filter(counts).map((block) => (block.interval.end <= end
        ? block
        : endLoose(block, end))),
    })),
    events: props.events.filter(
      ({ second }) => second <= end || !(second <= last),
    ),
    masses: props.masses.filter(counts).map((one) => ({
      ...one,
      interval: until(one.interval),
    })),
  };
}
