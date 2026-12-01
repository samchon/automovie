import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { resolveHumanTrunk } from "./resolveHumanTrunk";
import { HUMAN_BONES_SHOULDERS } from "../../posture/internal/HUMAN_BONES_SHOULDERS";
import type { IHumanPlacedFK } from "./IHumanPlacedFK";

/*
 * The midpoint of the two shoulder joints on a posture, world metres.
 * Parameter body: The body.
 * Parameter posture: The posture, as written so far.
 * Parameter resolution: Optional current-person FK source borrowed for this raw
 * authored-trunk observation.
 * Returns: The point.
 */
export function humanPlacedShoulders(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  resolution?: IHumanPlacedFK,
): IAutoMovieVector3 {
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = resolveHumanTrunk(
    body,
    posture,
    undefined,
    resolution,
    HUMAN_BONES_SHOULDERS,
  );
  return AutoMovieEngineVector3.lerp(
    bones.get("leftUpperArm")!.worldPosition,
    bones.get("rightUpperArm")!.worldPosition,
    0.5,
  );
}
