import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { IPasses } from "../leg-solving/IPasses";
import { linkFrame } from "../staging-reporting/linkFrame";
import { WORLD } from "./WORLD";
import { placeFramesIn } from "./placeFramesIn";

/** Place a link in the world while the bodies stand in one pose. A body of -1 is the world. */
export function placeLink(props: {
  readonly passes: Pick<IPasses, "sweepTree" | "placeFrames">;
  readonly staging: IAutoMovieResolvedStaging;
  readonly pose: IAutoMovieResolvedPose;
  readonly body: number;
  readonly link: number;
}): IAutoMovieStagingResult<IAutoMovieRigidTransform> {
  if (props.body === -1) return { success: true, value: WORLD.at };
  const placed: IAutoMovieStagingResult<readonly AutoMovieKinematicsFrameReading.IPlaced[]> = placeFramesIn(
    {
      ...props,
      frames: [linkFrame(props.body, props.link)],
      relations: [],
    },
  );
  return placed.success
    ? { success: true, value: placed.value[0]!.at }
    : placed;
}
