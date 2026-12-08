import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBikeTransfer,
  IAutoMovieVector3,
} from "@automovie/interface";

import { FORWARD } from "../reference-frames/FORWARD";
import { humanFrameTurn } from "../reference-frames/humanFrameTurn";
import { BICYCLE_FLOOR_TOLERANCE } from "./BICYCLE_FLOOR_TOLERANCE";

/**
 * The race line a bicycle transfer meets (World Triathlon Competition Rules
 * §7.1(h, j)): a mount counts a sole wholly on the floor, within `FLOOR`, past
 * the mount line along its heading; a dismount one wholly on the floor short of
 * the dismount line.
 * Parameter line: The line's place and heading on the trajectory.
 * Parameter mount: Whether the transfer mounts.
 * Returns: Whether a sole's points qualify.
 */
export function prepareHumanBikeTransferLine(
  line: IAutoMovieMotionHumanBikeTransfer["line"],
  mount: boolean,
): (sole: readonly IAutoMovieVector3[]) => boolean {
  const onward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    humanFrameTurn(line.heading),
    FORWARD,
  );
  const origin: IAutoMovieVector3 = { x: line.x, y: 0, z: line.z };
  const sign: number = mount ? 1 : -1;
  return (sole: readonly IAutoMovieVector3[]): boolean =>
    sole.every(
      (point: IAutoMovieVector3): boolean =>
        Math.abs(point.y) <= BICYCLE_FLOOR_TOLERANCE &&
        sign *
          AutoMovieEngineVector3.dot(AutoMovieEngineVector3.subtract(point, origin), onward) >
          0,
    );
}
