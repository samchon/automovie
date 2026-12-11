import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieQuaternion,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareReadPreparedRotation } from "../prepared-track-sampling/prepareReadPreparedRotation";
import { placeHumanKeys } from "../prepared-tracks/placeHumanKeys";
import { prepareHumanCurve } from "../prepared-tracks/prepareHumanCurve";

/** Refine the inherited attitude against the rotation the root track displays. */
export function prepareArcRotation(
  start: number,
  end: number,
  heading: IAutoMovieQuaternion,
  beneath: (t: number) => IAutoMovieMotionHumanPosture,
  parts: readonly IAutoMovieMotionHumanPreparedPart[],
): IAutoMovieResult<IAutoMovieMotionHumanPreparedCurve, IAutoMovieMotionError, IAutoMovieMotionHumanPreparedCurve | null> {
  function at(t: number): IAutoMovieQuaternion {
    return humanPostureHeading(beneath(t));
  }
  // At the end the arc stops writing. Use its side of any change there.
  const insideEnd: number =
    end === Infinity
      ? Number.MAX_VALUE
      : AutoMovieEngineMath.adjacentFloat64(end, false);
  const arrival: IAutoMovieQuaternion = at(insideEnd);
  const bound: number =
    (AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180;
  // A short turn can lie between the arc's initial quarter points.
  const instants: number[] = [start, end];
  for (const part of parts)
    for (const track of part.tracks) {
      if (
        track.type !== "root" &&
        !(track.type === "posture" && track.channels.includes("root"))
      )
        continue;
      const first: number = Math.max(start, track.start);
      const last: number = Math.min(end, track.end);
      if (first >= last) continue;
      if (first > start) instants.push(first);
      if (last < end) instants.push(last);
      for (const curve of [
        track.type === "root" ? track.rotation : undefined,
        track.weight,
        track.mask,
      ])
        for (const time of curve?.times ?? [])
          if (first < time && time < last) instants.push(time);
    }
  instants.sort((a: number, b: number): number => a - b);
  let rotation!: IAutoMovieMotionHumanPreparedCurve;
  const fitted = placeHumanKeys({
    times: instants.filter(
      (time: number, i: number): boolean => time !== instants[i - 1],
    ),
    error: (times: readonly number[]): ((t: number) => number) => {
      rotation = prepareHumanCurve({
        type: "rotation",
        keys: times.map(
          (time: number, i: number): AutoMovieEngineMotionKeyCurve.IRotationKey =>
            i === 0
              ? { type: "stop", time, value: heading }
              : i === times.length - 1
                ? { type: "stop", time, value: time === end ? arrival : at(time) }
                : { type: "pass", time, value: at(time) },
        ),
      });
      const read: (t: number) => IAutoMovieQuaternion =
        prepareReadPreparedRotation(rotation);
      return (t: number): number =>
        AutoMovieEngineQuaternion.angle(
          read(t),
          t === end ? arrival : at(t),
        ) / bound;
    },
  });
  if (!fitted.success && fitted.value === null) return { ...fitted, value: null };
  return { ...fitted, value: rotation };
}
