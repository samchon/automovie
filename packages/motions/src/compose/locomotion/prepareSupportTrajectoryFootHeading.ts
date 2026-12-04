import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";

/*
 * The heading a posture turns a foot to, degrees: its posed foot's.
 * Parameter body: The canonical motion body.
 * Parameter foot: Which foot.
 * Returns: The foot's heading about the vertical, degrees, in a posture.
 */
export function prepareSupportTrajectoryFootHeading(
  body: IAutoMovieMotionHumanBody,
  foot: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => number {
  const left: boolean = foot === "left";
  const index: number = left
    ? AutoMovieEngineBoneIndex.leftFoot
    : AutoMovieEngineBoneIndex.rightFoot;
  const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
    left ? "leftFoot" : "rightFoot",
  ]);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (posture) =>
    humanFootHeading(bonesOf(resolve(posture).pose)[index]!.worldRotation);
}
