import type { AutoMovieHumanF1FaceCentres } from "../../../generation/AutoMovieHumanF1FaceCentres";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { humanSegmentFrameToLocal } from "../../kinematics/segment-frame/humanSegmentFrameToLocal";


/**
 * The lips' dividing surface: the wedge about the mouth's line between the half plane through sublabiale and the one through subnasale,
 * closed by the planes at the line's two ends. The measure is the greatest of the arc past either half plane at the point's own radius
 * and the distance past an end: negative inside, where the skin is the lips'.
 */
export function humanF1FaceCentresWedge(mouth: AutoMovieHumanF1FaceCentres.IMuzzle, sublabiale: AutoMovieVector3Tuple, subnasale: AutoMovieVector3Tuple): (p: AutoMovieVector3Tuple) => number {
  function phase(p: AutoMovieVector3Tuple): [number, number, number] {
    const q: AutoMovieVector3Tuple = humanSegmentFrameToLocal(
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
