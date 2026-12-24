import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMovieKinematicsFrameReading } from "@automovie/kinematics";

import type { IPasses } from "./IPasses";
import { placeFramesIn } from "./placeFramesIn";

const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** Place a link in the world while the bodies stand in one pose. A body of -1 is the world. */
export function placeLink(props: {
  readonly passes: Pick<IPasses, "sweepTree" | "placeFrames">;
  readonly staging: IAutoMovieResolvedStaging;
  readonly pose: IAutoMovieResolvedPose;
  readonly body: number;
  readonly link: number;
}): IAutoMovieStagingResult<IAutoMovieRigidTransform> {
  if (props.body === -1) return { success: true, value: ORIGIN };
  const placed: IAutoMovieStagingResult<readonly AutoMovieKinematicsFrameReading.IPlaced[]> = placeFramesIn(
    {
      ...props,
      frames: [
        {
          type: "fixed",
          body: props.body,
          link: props.link,
          site: -1,
          transform: ORIGIN,
        },
      ],
      relations: [],
    },
  );
  return placed.success
    ? { success: true, value: placed.value[0]!.at }
    : placed;
}
