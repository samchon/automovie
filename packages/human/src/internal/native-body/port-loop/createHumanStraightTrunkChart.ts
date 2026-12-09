import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { humanSegmentFramePerpendicular } from "../../kinematics/segment-frame/humanSegmentFramePerpendicular";
import { humanSegmentFrameToLocal } from "../../kinematics/segment-frame/humanSegmentFrameToLocal";
import { humanSegmentFrameToLocalDirection } from "../../kinematics/segment-frame/humanSegmentFrameToLocalDirection";
import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";
import type { IHumanTrunkChartPoint } from "./IHumanTrunkChartPoint";

/**
 * Construct a rigid-motion-invariant straight-axis trunk chart reader anchored
 * in the root (pelvis) segment frame (`Derived`).
 *
 * Mathematical basis:
 * - Maps world points into the pelvis local frame so rigid global motions of
 *   the figure leave every `(station, u, v)` chart coordinate invariant.
 * - Constructs the right-handed orthonormal triad `(u, v, t)` with `t` along
 *   `trunkEnd - trunkStart`, `u = perp(trunkUp, t)`, and `v = u x t`, matching
 *   the engine's cylindrical loft chart phase `atan2(v, u)`.
 */
export function createHumanStraightTrunkChart(
  pelvisFrame: IAutoMovieHumanSegmentFrame,
  trunkStart: AutoMovieVector3Tuple,
  trunkEnd: AutoMovieVector3Tuple,
  trunkUp: AutoMovieVector3Tuple,
): (p: readonly number[]) => IHumanTrunkChartPoint {
  const floor: AutoMovieVector3Tuple = humanSegmentFrameToLocal(
    pelvisFrame,
    trunkStart,
  );
  const t: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    AutoMovieEngineSolidVector.sub(
      humanSegmentFrameToLocal(pelvisFrame, trunkEnd),
      floor,
    ),
  );
  const u: AutoMovieVector3Tuple = humanSegmentFramePerpendicular(
    humanSegmentFrameToLocalDirection(pelvisFrame, trunkUp),
    t,
  );
  const v: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(u, t);
  return (p: readonly number[]): IHumanTrunkChartPoint => {
    const q: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
      humanSegmentFrameToLocal(pelvisFrame, [p[0]!, p[1]!, p[2]!]),
      floor,
    );
    return {
      station: AutoMovieEngineSolidVector.dot(q, t),
      u: AutoMovieEngineSolidVector.dot(q, u),
      v: AutoMovieEngineSolidVector.dot(q, v),
    };
  };
}
