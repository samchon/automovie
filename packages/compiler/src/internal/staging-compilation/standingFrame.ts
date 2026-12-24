import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IPasses } from "./IPasses";
import { placeStarts } from "./placeStarts";

/**
 * Place a frame that never moves in the world: one of the world, or one on the root of a
 * fixed body. `null` stands for any other frame.
 */
export function standingFrame(props: {
  readonly passes: Pick<IPasses, "sweepTree" | "placeFrames">;
  readonly staging: IAutoMovieResolvedStaging;
  readonly frame: IAutoMovieResolvedFrame;
}): IAutoMovieStagingResult<IAutoMovieRigidTransform | null> {
  const { staging, frame } = props;
  if (frame.type !== "fixed") return { success: true, value: null };
  if (frame.body === -1) return { success: true, value: frame.transform };
  if (!staging.bodies[frame.body]!.fixed || frame.link !== 0) return { success: true, value: null };
  const starts: IAutoMovieStagingResult<IAutoMovieResolvedPose> = placeStarts(props);
  if (!starts.success) return starts;
  const own: IAutoMovieResolvedPose.IBody | undefined = starts.value.bodies.find((one) => one.body === frame.body);
  return {
    success: true,
    value: own === undefined ? null : AutoMovieGeometryRigidTransform.prepareCompose(own.root)(frame.transform),
  };
}
