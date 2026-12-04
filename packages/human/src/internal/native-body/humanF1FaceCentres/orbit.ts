import type { AutoMovieVector3Tuple, IAutoMovieHumanSegmentFrame } from "@automovie/interface";
import { AutoMovieHumanF1FacePriors } from "../../../generation/AutoMovieHumanF1FacePriors";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

export function orbit(frame: IAutoMovieHumanSegmentFrame, breadth: number = AutoMovieHumanF1FacePriors.ORBIT_BREADTH_MM, height: number = AutoMovieHumanF1FacePriors.ORBIT_HEIGHT_MM): (p: AutoMovieVector3Tuple) => number {
  const a: number = breadth / 2;
  const b: number = height / 2;
  return (p: AutoMovieVector3Tuple): number => {
    const q: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.toLocal(
      frame,
      p,
    );
    return Math.max(
      (Math.hypot(q[2] / a, q[1] / b) - 1) * Math.sqrt(a * b),
      -q[0],
    );
  };
}
