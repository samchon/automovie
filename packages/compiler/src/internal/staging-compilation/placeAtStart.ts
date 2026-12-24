import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMovieKinematicsFrameReading } from "@automovie/kinematics";

import type { IPasses } from "./IPasses";
import { bodiesOfFrame } from "./bodiesOfFrame";
import { placeFramesIn } from "./placeFramesIn";
import { placeStarts } from "./placeStarts";
import { relativeTo } from "./relativeTo";
import { stagingFinding } from "./stagingFinding";

/** Read one frame in another one while every body stands where it begins. */
export function placeAtStart(props: {
  readonly passes: Pick<IPasses, "sweepTree" | "placeFrames">;
  readonly staging: IAutoMovieResolvedStaging;
  readonly frame: IAutoMovieResolvedFrame;
  readonly within: IAutoMovieResolvedFrame;
}): IAutoMovieStagingResult<IAutoMovieRigidTransform> {
  const starts: IAutoMovieStagingResult<IAutoMovieResolvedPose> = placeStarts(props);
  if (!starts.success) return starts;
  const missing: number | undefined = [...bodiesOfFrame(props.frame), ...bodiesOfFrame(props.within)].find(
    (body) => !starts.value.bodies.some((one) => one.body === body),
  );
  if (missing !== undefined)
    return {
      success: false,
      value: null,
      errors: [
        stagingFinding({
          kind: "missing",
          segments: ["course"],
          value: props.staging.bodies[missing]!.id,
          expected: "A way with the place at which it begins",
          reason: `The way states where it goes and not where it begins, and ${props.staging.bodies[missing]!.id} has no start from which that could be read.`,
          fix: "State the first place of the way as its first point, or give this body a start.",
        }),
      ],
    };
  const placed: IAutoMovieStagingResult<readonly AutoMovieKinematicsFrameReading.IPlaced[]> = placeFramesIn({
    passes: props.passes,
    staging: props.staging,
    pose: starts.value,
    frames: [props.frame, props.within],
    relations: [],
  });
  if (!placed.success) return placed;
  return { success: true, value: relativeTo(placed.value[1]!.at, placed.value[0]!.at) };
}
