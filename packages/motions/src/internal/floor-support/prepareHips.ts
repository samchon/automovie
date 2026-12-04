import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";

/*
 * Where a posture's hips joint is: its root plus the hips' rest place turned
 * by its heading.
 */
export function prepareHips(
  body: IAutoMovieMotionHumanBody,
): (
  posture: Pick<
    IAutoMovieMotionHumanPosture,
    "root" | "yaw" | "pitch" | "roll"
  >,
) => IAutoMovieVector3 {
  const rest: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
  return (
    posture: Pick<
      IAutoMovieMotionHumanPosture,
      "root" | "yaw" | "pitch" | "roll"
    >,
  ): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      posture.root,
      AutoMovieEngineQuaternion.rotateVector(
        humanPostureHeading(posture),
        rest,
      ),
    );
}
