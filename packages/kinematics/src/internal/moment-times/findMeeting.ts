import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMeetingTime } from "../../services/AutoMovieKinematicsMeetingTime";
import { timesFinding } from "../path-timing/timesFinding";
import { isUnbounded } from "./isUnbounded";
import { joinCovers } from "./joinCovers";
import { missedMeeting } from "./missedMeeting";
import { readyMeeting } from "./readyMeeting";

/** Share of the tolerance by which a meeting may be early. */
const EARLY_SHARE = 1 / 4;

/**
 * The first reading at which those who go can have covered the gap to a target.
 *
 * The gap and what can be covered are read at even steps, and also at each second at which
 * somebody leaves or could first arrive, since what is covered may jump there. Between the last
 * reading with a gap and the first without one, what is left is taken to fall evenly, and the
 * second at which that line reaches nothing is the answer.
 *
 * Where there is no meeting, the reading with the least distance left stands beside the finding.
 */
export function findMeeting(
  props: AutoMovieKinematicsMeetingTime.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsMeetingTime.IMeeting, AutoMovieKinematicsMeetingTime.IMeeting> {
  const { target, goers, interval, step, tolerance }: AutoMovieKinematicsMeetingTime.IProps = props;
  const errors: ReturnType<typeof timesFinding>[] = goers.flatMap(
    (goer, index: number): ReturnType<typeof timesFinding>[] =>
      isUnbounded(goer)
        ? [
            timesFinding("AutoMovieKinematicsMeetingTime.find", {
              kind: "missing",
              value: index,
              expected: "A greatest speed, a greatest change of speed or a wanted time for each that goes",
              reason: "Without any limit it covers every distance at once, and it is played so.",
              fix: "State a limit in the rig, or the time that the movement wants.",
            }),
          ]
        : [],
  );

  const place: Float64Array = new Float64Array(3);
  const origin: IAutoMovieVector3 = goers.length === 1
    ? goers[0].at
    : { x: 0, y: 0, z: 0 };
  const placeAt = (second: number): IAutoMovieVector3 => {
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      target,
      second,
      "right",
      place,
    );
    return { x: place[0], y: place[1], z: place[2] };
  };
  const jumps: readonly number[] = goers.flatMap(readyMeeting);
  let second: number = Math.min(
    interval.end,
    Math.max(
      interval.start,
      Math.min(...goers.map(({ leaves }): number => leaves)),
    ),
  );
  let before: { readonly second: number; readonly left: number } | null = null;
  let nearest: AutoMovieKinematicsMeetingTime.IMeeting | null = null;
  let least: number = Infinity;
  for (;;) {
    const at: IAutoMovieVector3 = placeAt(second);
    const gap: number = AutoMovieGeometryMath.hypot(
      at.x - origin.x,
      at.y - origin.y,
      at.z - origin.z,
    );
    const left: number = gap -
      joinCovers(goers, second + tolerance * EARLY_SHARE);
    if (left <= 0) {
      // Where what is covered jumps, no line leads there and the reading itself is the answer.
      const met: number = before === null || !Number.isFinite(before.left - left)
        ? second
        : before.second + (second - before.second) * (before.left / (before.left - left));
      const value: AutoMovieKinematicsMeetingTime.IMeeting = {
        second: met,
        at: placeAt(met),
      };
      return errors.length === 0
        ? { success: true, value }
        : { success: false, value, errors };
    }
    const rest: number = gap - Math.max(0, joinCovers(goers, second));
    if (nearest === null || rest < least)
      [nearest, least] = [{ second, at }, rest];
    if (second >= interval.end)
      return { success: false, value: nearest, errors: [...errors, missedMeeting(props, nearest.second, least)] };
    before = { second, left };
    second = Math.min(
      interval.end,
      second + step,
      ...jumps.map((jump: number): number => jump > second ? jump : Infinity),
    );
  }
}
