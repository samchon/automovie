import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { resolveHumanTrunk } from "./resolveHumanTrunk";
import { HUMAN_BONES_CHEST } from "../../posture/internal/HUMAN_BONES_CHEST";
import type { IHumanPlacedFK } from "./IHumanPlacedFK";

/*
 * Prepare a fixed chest frame for several points carried with a movement.
 * Parameter body: The unchanged body whose trunk carries the points.
 * Parameter standing: The unchanged posture where each source point was authored.
 * Returns: A current-posture reader; each call reads its chest once and
 * returns a point transform from the original world frame to the current
 * world frame.
 */
export function humanPlacedCarryFrom(
  body: IAutoMovieMotionHumanBody,
  standing: IAutoMovieMotionHumanPosture,
): (
  posture: IAutoMovieMotionHumanPosture,
  resolution?: IHumanPlacedFK,
) => (point: IAutoMovieVector3) => IAutoMovieVector3 {
  const from: IAutoMovieResolvedBone = resolveHumanTrunk(
    body,
    standing,
    undefined,
    undefined,
    HUMAN_BONES_CHEST,
  ).get("chest")!;
  const inverse: ReturnType<typeof AutoMovieEngineQuaternion.inverse> =
    AutoMovieEngineQuaternion.inverse(from.worldRotation);
  return (
    posture: IAutoMovieMotionHumanPosture,
    resolution?: IHumanPlacedFK,
  ): ((point: IAutoMovieVector3) => IAutoMovieVector3) => {
    const to: IAutoMovieResolvedBone = resolveHumanTrunk(
      body,
      posture,
      undefined,
      resolution,
      HUMAN_BONES_CHEST,
    ).get("chest")!;
    const rotation: ReturnType<typeof AutoMovieEngineQuaternion.multiply> =
      AutoMovieEngineQuaternion.multiply(to.worldRotation, inverse);
    return (point: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        to.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(
          rotation,
          AutoMovieEngineVector3.subtract(point, from.worldPosition),
        ),
      );
  };
}
