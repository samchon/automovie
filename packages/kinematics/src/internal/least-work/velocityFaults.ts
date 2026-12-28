import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IFaults } from "./IFaults";
import type { IMovementPart } from "./IMovementPart";
import type { IPlaceState } from "./IPlaceState";
import type { ISampled } from "./ISampled";
import type { ISampledRow } from "./ISampledRow";
import type { KeptPart } from "./KeptPart";
import { movementParts } from "./movementParts";
import { prepareSight } from "./prepareSight";
import { searchFaults } from "./searchFaults";
import { sizeRow } from "./sizeRow";
import { weighRows } from "./weighRows";

/**
 * Find where a frame does not have the speed or the turning speed that a goal wants.
 *
 * The number that is compared is the length of the difference of both velocities in the axes
 * of the frame in which the wish is stated.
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
  kept: KeptPart,
  shared?: {
    readonly see: (second: number, side: AutoMovieCompilerSide) => IPlaceState | string;
    readonly parts: (interval: IAutoMovieMotionInterval) => readonly IMovementPart[];
  },
): IFaults {
  const { staging, reads, masses } = props;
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
    { bodies, load, interval: free },
  ): boolean =>
    load === null && free.start <= interval.start && interval.start < free.end && moved.some((
      body: number,
    ): boolean => bodies.includes(body)),
  );
  const see: (second: number, side: AutoMovieCompilerSide) => IPlaceState | string =
    shared?.see ?? prepareSight(props, number, frames);
  return searchFaults({
    kept,
    parts: shared !== undefined
      ? shared.parts(interval)
      : movementParts(props, one, frames, [], [], interval),
    side: one.from === one.to && !leaves ? "left" : "right",
    read: (second: number, side: AutoMovieCompilerSide): ISampled | string => {
      const seen: IPlaceState | string = see(second, side);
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
  });
}
