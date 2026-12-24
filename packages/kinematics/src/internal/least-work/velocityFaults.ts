import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsFrameVariation } from "../../services/AutoMovieKinematicsFrameVariation";
import type { IFaults } from "./IFaults";
import type { IPlaceState } from "./IPlaceState";
import type { ISampled } from "./ISampled";
import type { ISampledRow } from "./ISampledRow";
import { carriedRelations } from "./carriedRelations";
import { encloseRows } from "./encloseRows";
import { movementCuts } from "./movementCuts";
import { searchFaults } from "./searchFaults";
import { seeFrame } from "./seeFrame";
import { sizeRow } from "./sizeRow";
import { weighRows } from "./weighRows";

/**
 * Find where a frame does not have the speed or the turning speed that a goal wants.
 *
 * The number that is compared is the length of the difference of both velocities in the axes
 * of the frame in which the wish is stated. Between two seconds a velocity leaves the
 * straight line between its two values by at most the square of the length times the bound of
 * its second rate over 8, and the length of a difference is greatest at an end of a line. A
 * turning speed `w` has `R' = [w] R`, so with the bounds `a`, `b` and `c` of the first three
 * rates of the axes its second rate is at most `c + 3 a b`.
 *
 * A single moment is read before it. A body that nothing bears behind it leaves with the
 * speed that it has behind it, so there that one is read.
 *
 * @param wanted The velocity, in metres or degrees per second.
 */
export function velocityFaults(
  props: AutoMovieKinematicsBaseChecking.IProps,
  number: number,
  part: "linear" | "angular",
  wanted: IAutoMovieVector3,
  tolerance: number,
  interval: IAutoMovieMotionInterval,
): IFaults {
  const { staging, pieces, reads, masses } = props;
  const one: IAutoMovieResolvedStatement = staging.statements[number]!;
  const frames: readonly [IAutoMovieResolvedFrame, IAutoMovieResolvedFrame] = [
    one.frames[0]!,
    one.frames[1]!,
  ];
  const { ends, masses: weighed } = reads.statements[number]!;
  const moved: readonly number[] = [
    ...ends.filter(({ target }): boolean => !target).map(({ body }): number => body),
    ...weighed,
  ];
  const leaves: boolean = masses.some((
    { bodies, loads, interval: free },
  ): boolean =>
    loads.length === 0 && free.start <= interval.start && interval.start < free.end && moved.some((
      body: number,
    ): boolean => bodies.includes(body)),
  );
  return searchFaults({
    seconds: movementCuts(props, one, frames, [], interval),
    shortest: staging.staging.tolerance.time,
    side: one.from === one.to && !leaves ? "left" : "right",
    read: (second: number, side: AutoMovieCompilerSide): ISampled | string => {
      const seen: IPlaceState | string = seeFrame(
        props,
        number,
        frames,
        second,
        side,
      );
      if (typeof seen === "string") return seen;
      const miss: number = AutoMovieGeometryVector3.distance(
        seen.velocity[part],
        wanted,
      );
      const row: ISampledRow = sizeRow(
        `velocity.${part}`,
        part === "linear" ? "m/s" : "deg/s",
        miss,
        [-Infinity, 0],
        tolerance,
      );
      return weighRows(second, [row]);
    },
    enclose: (first: ISampled, last: ISampled) => {
      const found = AutoMovieKinematicsFrameVariation.bound({
        staging,
        pieces,
        tracks: props.tracks ?? [],
        frame: frames[1],
        in: frames[0],
        interval: { start: first.second, end: last.second },
        relations: carriedRelations(
          props,
          frames,
          (first.second + last.second) / 2,
        ),
      });
      if (!found.success) return found.errors[0]!.reason;
      const { place, axes } = found.value;
      const second: number = part === "linear"
        ? place[2]!
        : (axes[2]! + 3 * axes[0]! * axes[1]!) * AutoMovieGeometryMath.degrees(1);
      if (second === Infinity && axes[0]! < Infinity)
        return "How evenly this speed changes between two seconds has no bound here.";
      return encloseRows(first, last, [
        { first: Infinity, second, fourth: Infinity, asked: null },
      ]);
    },
  });
}
