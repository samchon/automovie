import type { IAutoMovieMotionChain, IAutoMovieJointLimitRotation, IAutoMovieJointLimitClinical } from "@automovie/interface";
import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";

import { widest } from "./widest";

/**
 * A link's swing reach, degrees: how far its limit lets it swing, the weight
 * its share of each turn is taken by.
 */
export function reachOf(link: IAutoMovieMotionChain.ILink): number {
  const limit: IAutoMovieJointLimitRotation = link.limit;
  if (limit.type === "free") return 180;
  if (limit.type === "cone") return limit.swing;
  if (limit.type === "swing-twist") return limit.limit.reach ?? 180;
  const c: IAutoMovieJointLimitClinical["constraint"] = limit.constraint;
  const corner: number = AutoMovieEngineKinematics.swingConeAngle(
    widest(c.flexion),
    widest(c.abduction),
  );
  return c.swingDeg === undefined || c.swingDeg === null
    ? corner
    : Math.min(corner, c.swingDeg);
}
