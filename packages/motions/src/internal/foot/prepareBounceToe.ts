import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import type { IRockerHeight } from "./IRockerHeight";
import { rockerHeight } from "./rockerHeight";

/** Counter-rotate the articulated toe as the MTP joint moves in the rocker. */
export function prepareBounceToe(
  body: IAutoMovieMotionHumanActionContext["body"],
  side: AutoMovieHumanSide,
  entry: number,
  rotation: IAutoMovieQuaternion,
  ankle: IAutoMovieVector3,
): (
  angle: number,
  point: IAutoMovieVector3,
  rocked: IAutoMovieQuaternion,
) => number {
  // Retain the toe pad's height as in everyday/internal/seatedHeelBounce.ts.
  const mtp: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "mtp")();
  const toe: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "toe")(
    entry,
  );
  const height: IRockerHeight = rockerHeight(
    rotation,
    AutoMovieCoreVector3.subtract(toe, mtp),
  );
  const neutral: number =
    ankle.y +
      AutoMovieCoreQuaternion.rotateVector(rotation, mtp).y +
      height.cosine;
  return (
    angle: number,
    point: IAutoMovieVector3,
    rocked: IAutoMovieQuaternion,
  ): number => {
    const centre: number =
      point.y + AutoMovieCoreQuaternion.rotateVector(rocked, mtp).y;
    return entry + angle - height.angle(neutral - centre);
  };
}
