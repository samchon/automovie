import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFrameWorld } from "../../reference-frames/prepareHumanFrameWorld";

/**
 * Heading-relative offset from the entry, with an independently chosen world
 * height.
 */
export function prepareAlong(
  entry: IAutoMovieMotionHumanPosture,
): (distance: number, height: number) => IAutoMovieVector3 {
  const { root, yaw } = entry;
  const r: number = (yaw * Math.PI) / 180;
  const world = prepareHumanFrameWorld(Math.cos(r), Math.sin(r));
  return (distance: number, height: number): IAutoMovieVector3 =>
    world({ ...root, y: height }, { x: 0, y: 0, z: distance });
}
