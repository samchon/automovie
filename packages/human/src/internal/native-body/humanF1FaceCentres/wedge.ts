import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

import type { IMuzzle } from "./IMuzzle";

export function wedge(mouth: IMuzzle, sublabiale: AutoMovieVector3Tuple, subnasale: AutoMovieVector3Tuple): (p: AutoMovieVector3Tuple) => number {
  function phase(p: AutoMovieVector3Tuple): [number, number, number] {
    const q: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.toLocal(
      mouth.frame,
      p,
    );
    return [Math.atan2(q[1], q[0]), Math.hypot(q[0], q[1]), q[2]];
  }
  const low: number = phase(sublabiale)[0];
  const high: number = phase(subnasale)[0];
  return (p: AutoMovieVector3Tuple): number => {
    const [phi, r, z]: [number, number, number] = phase(p);
    return Math.max(
      r * (phi - high),
      r * (low - phi),
      Math.abs(z) - mouth.half,
    );
  };
}
