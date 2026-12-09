import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanSegmentFrameToLocal } from "../../kinematics/segment-frame/humanSegmentFrameToLocal";
import type { IHumanFaceMuzzle } from "./IHumanFaceMuzzle";

/**
 * Signed dividing surface for the labial region: an angular wedge about the
 * muzzle line bounded by the half-planes through sublabiale (inferior) and
 * subnasale (superior), capped at `|z| = mouth.half` (bilateral cheilia).
 *
 * Basis: `Derived` cylindrical-wedge signed measure (negative inside the lips).
 */
export function humanFaceCentresWedge(
  mouth: IHumanFaceMuzzle,
  sublabiale: AutoMovieVector3Tuple,
  subnasale: AutoMovieVector3Tuple,
): (point: AutoMovieVector3Tuple) => number {
  if (!(mouth.half > 0))
    throw new Error("labial dividing wedge requires positive mouth half-width");
  function phase(point: AutoMovieVector3Tuple): [number, number, number] {
    const q: AutoMovieVector3Tuple = humanSegmentFrameToLocal(
      mouth.frame,
      point,
    );
    return [Math.atan2(q[1], q[0]), Math.hypot(q[0], q[1]), q[2]];
  }
  const low: number = phase(sublabiale)[0];
  const high: number = phase(subnasale)[0];
  if (!(high > low))
    throw new Error("labial dividing wedge requires subnasale above sublabiale");
  return (point: AutoMovieVector3Tuple): number => {
    const [phi, r, z]: [number, number, number] = phase(point);
    return Math.max(
      r * (phi - high),
      r * (low - phi),
      Math.abs(z) - mouth.half,
    );
  };
}
