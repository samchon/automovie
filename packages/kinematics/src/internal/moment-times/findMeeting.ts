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
import { targetSpeed } from "./targetSpeed";

/** Share of the tolerance by which a meeting may be early. */
const EARLY_SHARE = 1 / 4;

/** Share of the tolerance that a step has at least, so that the steps end. */
const STEP_SHARE = 1 / 8;

/**
 * The first second at which those who go can have covered the gap to a moving target.
 *
 * From each second it goes on for as long as the target cannot close what is missing,
 * even at the greatest speed that it has before its next knot. What can be covered rises
 * with the time and what is missing falls at most evenly, so halving finds that step. No
 * meeting is stepped over, whatever the target does between two readings, except one that
 * opens and closes within the least step.
 *
 * Where there is no meeting, the reading with the least distance left stands beside the finding.
 *
 * @reference FCL ae86ecde, include/fcl/narrowphase/detail/conservative_advancement_func_matrix-inl.h:107-136 and include/fcl/narrowphase/detail/traversal/distance/mesh_conservative_advancement_traversal_node-inl.h:154-164, conservative advancement: go on by the time in which the gap cannot close, until that time is small. Departure: the reach of who goes grows with the time, so the step comes from its law and not from a quotient.
 */
export function findMeeting(
  props: AutoMovieKinematicsMeetingTime.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsMeetingTime.IMeeting, AutoMovieKinematicsMeetingTime.IMeeting> {
  const { target, goers, interval, tolerance }: AutoMovieKinematicsMeetingTime.IProps = props;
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
  const first: number = Math.max(
    interval.start,
    Math.min(...goers.map(({ leaves }): number => leaves)),
  );
  let second: number = Math.min(first, interval.end);
  let nearest: AutoMovieKinematicsMeetingTime.IMeeting | null = null;
  let least: number = Infinity;
  for (;;) {
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      target,
      second,
      "right",
      place,
    );
    const at: IAutoMovieVector3 = { x: place[0], y: place[1], z: place[2] };
    const gap: number = AutoMovieGeometryMath.hypot(
      at.x - origin.x,
      at.y - origin.y,
      at.z - origin.z,
    );
    const meeting: AutoMovieKinematicsMeetingTime.IMeeting = { second, at };
    if (
      first <= interval.end &&
      joinCovers(goers, second + tolerance * EARLY_SHARE) >= gap
    )
      return errors.length === 0 ? { success: true, value: meeting } : { success: false, value: meeting, errors };
    const left: number = gap - Math.max(0, joinCovers(goers, second));
    if (nearest === null || left < least) [nearest, least] = [meeting, left];
    if (second >= interval.end)
      return { success: false, value: nearest, errors: [...errors, missedMeeting(props, nearest.second, least)] };

    const next: number = Math.min(
      interval.end,
      ...goers.map(({ leaves }): number => leaves > second ? leaves : Infinity),
    );
    const { speed, until }: ReturnType<typeof targetSpeed> = targetSpeed(
      target,
      second,
      next,
    );
    const isShort = (step: number): boolean => joinCovers(goers, second + step) <
      gap - speed * step;
    let step: number = until - second;
    if (!isShort(step)) {
      let high: number = step;
      step = 0;
      for (let halving: number = 0; halving < HALVINGS; ++halving) {
        const middle: number = (step + high) / 2;
        if (isShort(middle)) step = middle;
        else high = middle;
      }
      second = Math.min(until, second + Math.max(step, tolerance * STEP_SHARE));
    } else second = until;
  }
}

/** Halvings of a step. They leave less than a thousandth of the tolerance of a step of a million tolerances. */
const HALVINGS = 30;
