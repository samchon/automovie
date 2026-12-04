import type { AutoMovieVector3Tuple, IAutoMovieHumanLimbFrame } from "@automovie/interface";
import { AutoMovieHumanFootGeometry } from "../../../generation/AutoMovieHumanFootGeometry";
import { AutoMovieHumanLimbFrame } from "../../../generation/AutoMovieHumanLimbFrame";

export function sample(
  s: IAutoMovieHumanLimbFrame.ISample,
  sign: 1 | -1,
): IAutoMovieHumanLimbFrame.ISample {
  if (sign === 1) return s;
  const n: number = s.ring.length;
  return {
    station: s.station,
    frame: AutoMovieHumanLimbFrame.mirror(s.frame),
    ring: s.ring.map(
      (_: AutoMovieVector3Tuple, m: number): AutoMovieVector3Tuple =>
        AutoMovieHumanFootGeometry.sided(s.ring[(n - m) % n]!, -1),
    ),
  };
}
