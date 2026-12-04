import type { AutoMovieVector3Tuple, IAutoMovieHumanF1, IAutoMovieHumanSegmentFrame } from "@automovie/interface";
import { AutoMovieHumanF1Placement } from "../../../generation/AutoMovieHumanF1Placement";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

import type { IChart } from "./IChart";

/**
 * The trunk's chart of a point of the figure's frame at a pose: its station
 * along the trunk's path and its coordinates across it, `u` along the
 * chart's `up` and `v = u x t` as the engine charts a path, whose angle
 * `atan2(v, u)` is the chart's phase. The point is mapped into the pelvis's
 * frame, the trunk's own, and read there about the trunk's path, so a port
 * loop read through it follows a posed child and does not change when the
 * whole figure moves. The trunk's path is straight and its chart has no
 * roll.
 */
export function trunkChart(
  placed: IAutoMovieHumanF1.IAssembly,
): (p: readonly number[]) => IChart {
  const pelvis: IAutoMovieHumanSegmentFrame = AutoMovieHumanF1Placement.frame(
    "pelvis",
    placed.frames,
  );
  const floor: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.toLocal(
    pelvis,
    placed.body.trunk.centres[0]!,
  );
  const t: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(
    AutoMovieHumanSegmentFrame.sub(
      AutoMovieHumanSegmentFrame.toLocal(
        pelvis,
        placed.body.trunk.centres[1]!,
      ),
      floor,
    ),
  );
  const u: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.perpendicular(
    AutoMovieHumanSegmentFrame.toLocalDirection(pelvis, placed.body.trunk.up),
    t,
  );
  const v: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.cross(u, t);
  return (p: readonly number[]): IChart => {
    const q: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.sub(
      AutoMovieHumanSegmentFrame.toLocal(pelvis, [p[0]!, p[1]!, p[2]!]),
      floor,
    );
    return {
      station: AutoMovieHumanSegmentFrame.dot(q, t),
      u: AutoMovieHumanSegmentFrame.dot(q, u),
      v: AutoMovieHumanSegmentFrame.dot(q, v),
    };
  };
}
