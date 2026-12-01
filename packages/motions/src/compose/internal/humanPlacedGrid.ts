import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTargetGrid,
  IAutoMovieMotionHumanTargetGridGrid,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { humanTargetFallback } from "./humanTargetFallback";
import { placeHumanTargetGrid } from "./placeHumanTargetGrid";

/*
 * A named grid place of the air around a posture, world metres: the heights
 * are the standing body's above the floor, and the distance and the lateral
 * are read from the floor point the pelvis stands over.
 * Parameter body: The body.
 * Parameter posture: The posture the place is read around, as written so far.
 * Parameter side: The hand, which the lateral names mirror by.
 * Parameter grid: The grid names.
 * Parameter nudge: A nudge in arm lengths; none when absent.
 * Returns: The point.
 */
export function humanPlacedGrid(
  body: IAutoMovieMotionHumanBody,
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw" | "pitch" | "roll">,
  side: AutoMovieHumanSide,
  grid: IAutoMovieMotionHumanTargetGridGrid,
  nudge?: IAutoMovieMotionHumanTargetGrid.INudge,
): IAutoMovieVector3 {
  const rest: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
  const hips: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    posture.root,
    AutoMovieEngineQuaternion.rotateVector(
      humanPostureHeading(posture),
      rest,
    ),
  );
  const standing: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    humanPostureHeading({ yaw: posture.yaw, pitch: 0, roll: 0 }),
    rest,
  );
  return humanTargetFallback(
    body,
    {
      root: AutoMovieEngineVector3.subtract(hips, standing),
      yaw: posture.yaw,
    },
    placeHumanTargetGrid(
      body,
      side,
      nudge === undefined ? grid : { at: grid, nudge },
    ),
  ).point;
}
