import type { IAutoMovieLoftSectionFrame, IAutoMovieViewAxis, IAutoMovieViewAxisJet } from "@automovie/interface";

import { subtract } from "./subtract";
import { dot } from "./dot";
import { cross } from "./cross";
import type { V } from "./V";

/*
 * Same local source-native prior at the original material station, in
 * mm/radians.
 */
export function readHumanF1RootChild(
  axis: IAutoMovieViewAxis.IAxis,
  point: V,
  station: number,
): [number, number] {
  const frame: IAutoMovieLoftSectionFrame = axis.at(station);
  const jet: IAutoMovieViewAxisJet.IJet | null = axis.jet?.(station) ?? null;
  if (jet === null)
    throw new Error("child coordinate prior requires its actual path2");
  const normal: V = cross(frame.v, frame.u);
  const speed: number = dot(normal, jet.first.origin);
  if (Math.abs(speed) === Infinity || speed <= 0)
    throw new Error("child path coordinate has no positive speed");
  const q: V = subtract(point, frame.origin);
  const u: number = dot(q, frame.u);
  const v: number = dot(q, frame.v);
  if (u * u + v * v <= 0)
    throw new Error("child polar coordinate is singular on the path");
  return [station + dot(q, normal) / speed, Math.atan2(v, u)];
}
