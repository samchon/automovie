import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLimbFrame,
} from "@automovie/interface";

import { humanLimbFrameMirror } from "../../kinematics/limb-frame/humanLimbFrameMirror";
import { humanFootGeometrySided } from "../foot-geometry/humanFootGeometrySided";

/** A left-frame section sample for a side. */
export function humanFootReflectionSample(
  s: IAutoMovieHumanLimbFrame.ISample,
  sign: 1 | -1,
): IAutoMovieHumanLimbFrame.ISample {
  if (sign === 1) return s;
  const n: number = s.ring.length;
  return {
    station: s.station,
    frame: humanLimbFrameMirror(s.frame),
    ring: s.ring.map(
      (_: AutoMovieVector3Tuple, m: number): AutoMovieVector3Tuple =>
        humanFootGeometrySided(s.ring[(n - m) % n]!, -1),
    ),
  };
}
