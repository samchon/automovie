import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanJointAxes } from "./IHumanJointAxes";
import type { ILimbReach } from "./ILimbReach";

/** The frame in which the directions of a limb are counted: from its twist axis, and around it from its flexion axis on. */
export function limbFrame(
  axes: Pick<IHumanJointAxes, "twist" | "flexion">,
): Pick<ILimbReach, "along" | "from" | "across"> {
  const along: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(axes.twist);
  const from: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(axes.flexion);
  return { along, from, across: AutoMovieGeometryVector3.cross(along, from) };
}
