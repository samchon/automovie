import type { AutoMovieVector3Tuple, IAutoMovieHumanNail } from "@automovie/interface";

import { tabled } from "./tabled";
import { sub } from "./sub";
import { dot } from "./dot";
import { cross } from "./cross";

export function owns(
  nail: IAutoMovieHumanNail.INail,
  point: readonly number[],
): boolean {
  const { frame, plan }: IAutoMovieHumanNail.INail = nail;
  const d: AutoMovieVector3Tuple = sub(point, frame.origin);
  const [x, y, z]: [number, number, number] = [
    dot(d, frame.distal),
    dot(d, frame.dorsal),
    dot(d, cross(frame.distal, frame.dorsal)),
  ];
  if (!(x >= plan.span[0] && x <= tabled(plan.front, z) && y >= plan.floor))
    return false;
  const [centre, deep, wide]: [number, number, number] = plan.bend;
  if (x < centre)
    return (
      Math.abs(z) <=
      wide * Math.sqrt(Math.max(0, 1 - ((centre - x) / deep) ** 2))
    );
  return Math.abs(z) <= tabled(plan.edges, x);
}
