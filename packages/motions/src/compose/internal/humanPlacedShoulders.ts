import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { resolveHumanTrunk } from "./resolveHumanTrunk";
import { HUMAN_BONES_SHOULDERS } from "../../posture/internal/HUMAN_BONES_SHOULDERS";

/*
 * The midpoint of the two shoulder joints on a posture, world metres.
 * Parameter body: The body.
 * Parameter posture: The posture, as written so far.
 * Returns: The point.
 */
export function humanPlacedShoulders(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieVector3 {
  const bones: IAutoMovieResolvedBones = resolveHumanTrunk(
    body,
    posture,
    undefined,
    HUMAN_BONES_SHOULDERS,
  );
  return AutoMovieEngineVector3.lerp(
    bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition,
    bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition,
    0.5,
  );
}
