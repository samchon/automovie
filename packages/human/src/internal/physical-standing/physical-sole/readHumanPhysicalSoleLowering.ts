import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieFitHumanPhysicalStandingPose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanPhysicalSolePoses } from "./HumanPhysicalSolePoses";
import { humanPhysicalSoleAnchor } from "./humanPhysicalSoleAnchor";

/**
 * How far a body must be set straight down for its knee to stand a shank's
 * length from the ankle of a planted foot, metres: the smaller root, so the
 * shank stays as near its authored line as the planted ankle allows; null
 * when no drop reaches it.
 */
export function readHumanPhysicalSoleLowering(
  profile: IAutoMovieFitHumanPhysicalStandingPose.IInput["profile"],
  poses: HumanPhysicalSolePoses,
  side: "left" | "right",
  foot: IAutoMovieRigidTransform,
): number | null {
  const knee: IAutoMovieVector3 = humanPhysicalSoleAnchor(
    profile,
    poses,
    `${side}LowerLeg`,
  );
  const ankle: IAutoMovieVector3 = humanPhysicalSoleAnchor(
    profile,
    poses,
    `${side}Foot`,
  );
  const target: IAutoMovieVector3 = humanPhysicalSoleAnchor(
    profile,
    { ...poses, [`${side}Foot`]: foot },
    `${side}Foot`,
  );
  const shank: number = AutoMovieGeometryVector3.length(
    AutoMovieGeometryVector3.subtract(knee, ankle),
  );
  const offset: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    knee,
    target,
  );

  // |offset - drop ŷ| = shank.
  const discriminant: number =
    offset.y * offset.y -
    (AutoMovieGeometryVector3.dot(offset, offset) - shank * shank);
  return discriminant < 0 ? null : offset.y - Math.sqrt(discriminant);
}
