import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { placeFramesIn } from "../frame-moving/placeFramesIn";
import { placeStarts } from "../frame-moving/placeStarts";
import { relativeTo } from "../frame-moving/relativeTo";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import type { IPasses } from "../leg-solving/IPasses";
import { standAtOrigin } from "../staging-opening/standAtOrigin";

/**
 * Read one frame in another one while every body stands where it begins.
 *
 * A body without a start stands at rest at the origin of the world, and that is told.
 */
export function placeAtStart(props: {
  readonly passes: Pick<IPasses, "sweepTree" | "placeFrames" | "tell">;
  readonly staging: IAutoMovieResolvedStaging;
  readonly frame: IAutoMovieResolvedFrame;
  readonly within: IAutoMovieResolvedFrame;
}): IAutoMovieStagingResult<IAutoMovieRigidTransform> {
  const starts: IAutoMovieStagingResult<IAutoMovieResolvedPose> = placeStarts(
    props,
  );
  if (!starts.success) return starts;
  const named: ReadonlySet<number> = new Set([
    ...bodiesOfFrame(props.frame),
    ...bodiesOfFrame(props.within),
  ]);
  const missing: readonly number[] = [...named].filter(
    (body) => !starts.value.bodies.some((one) => one.body === body),
  );
  for (const body of missing) {
    const { id } = props.staging.bodies[body]!;
    props.passes.tell(
      stagingFinding({
        kind: "missing",
        severity: "warning",
        segments: ["course"],
        value: id,
        expected: "A way with the place at which it begins",
        reason: `The way states where it goes and not where it begins, and ${id} has no start from which that could be read. It is taken to stand at the origin of the world.`,
        fix: "State the first place of the way as its first point, or give this body a start.",
      }),
    );
  }
  const origins: readonly IAutoMovieResolvedPose.IBody[] = missing.map((body) =>
    standAtOrigin(props.staging, body),
  );
  const pose: IAutoMovieResolvedPose = {
    bodies: [...starts.value.bodies, ...origins],
  };
  const placed: IAutoMovieStagingResult<readonly AutoMovieKinematicsFrameReading.IPlaced[]> = placeFramesIn({
    passes: props.passes,
    staging: props.staging,
    pose,
    // No correction has moved anything where it begins.
    bases: pose,
    frames: [props.frame, props.within],
    relations: [],
  });
  if (!placed.success) return placed;
  return {
    success: true,
    value: relativeTo(placed.value[1]!.at, placed.value[0]!.at),
  };
}
