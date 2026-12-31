import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { IPasses } from "../leg-solving/IPasses";
import { directionsBetween } from "./directionsBetween";
import { placeFramesIn } from "./placeFramesIn";

/**
 * Measure the six numbers of a relation in the poses from which it keeps some of them.
 *
 * Each number that is kept comes from the pose of its own moment, and any other one is 0.
 * `null` stands for a relation that keeps something from a moment without a pose.
 */
export function keptDirections(props: {
  readonly passes: Pick<IPasses, "sweepTree" | "placeFrames">;
  readonly staging: IAutoMovieResolvedStaging;
  readonly reads: IAutoMovieResolvedReads;
  readonly relation: number;
  readonly kept: readonly AutoMovieKinematicsPoseSolve.IKept[];
  /** Place derived frames that also read the movement at other moments. */
  readonly place?: (
    at: AutoMovieKinematicsPoseSolve.IKept,
    frames: readonly IAutoMovieResolvedFrame[],
  ) => ReturnType<typeof placeFramesIn>;
}): IAutoMovieStagingResult<Float64Array | null> {
  const { staging, relation } = props;
  const six: Float64Array = new Float64Array(6);
  const values = props.reads.statements[relation]!.values;
  let measured: Map<number, Float64Array> | undefined;
  for (const { moment, of } of values) {
    if (of.type !== "direction") continue;
    let directions: Float64Array | undefined = measured?.get(moment);
    if (directions === undefined) {
      const at: AutoMovieKinematicsPoseSolve.IKept | undefined = props.kept.find(
        (one) => one.moment === moment,
      );
      if (at === undefined) return { success: true, value: null };
      const frames = staging.statements[relation]!.frames.slice(0, 2);
      const placed: IAutoMovieStagingResult<readonly AutoMovieKinematicsFrameReading.IPlaced[]> =
        props.place && frames.some((frame) => frame.type === "derived")
          ? props.place(at, frames)
          : placeFramesIn({ passes: props.passes, staging, pose: at.pose, frames, relations: [] });
      if (!placed.success) return placed;
      directions = directionsBetween(placed.value[0]!.at, placed.value[1]!.at);
      if (values.length > 1) (measured ??= new Map()).set(moment, directions);
    }
    const index: number = AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.indexOf(of.direction);
    six[index] = directions[index]!;
  }
  return { success: true, value: six };
}
