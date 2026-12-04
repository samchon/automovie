import type { IAutoMovieLoftSectionFrame, IAutoMovieViewAxis, IAutoMovieViewAxisJet } from "@automovie/interface";

import { subtract } from "./subtract";
import { dot } from "./dot";
import { cross } from "./cross";
import type { V } from "./V";

/*
 * Straight-parent bare-coordinate prior, in mm/radians; not a relieved-skin
 * inverse.
 */
export function readHumanF1RootParent(
  axis: IAutoMovieViewAxis.IAxis,
  point: V,
): [number, number] {
  const frame: IAutoMovieLoftSectionFrame = axis.at(0);
  const normal: V = cross(frame.v, frame.u);
  const jet: IAutoMovieViewAxisJet.IJet | null = axis.jet?.(0) ?? null;
  if (jet === null)
    throw new Error(
      "parent raw-coordinate prior requires its actual path2",
    );
  const speed: number = dot(normal, jet.first.origin);
  if (Math.abs(speed) === Infinity || speed <= 0)
    throw new Error("parent path coordinate has no positive speed");
  const q: V = subtract(point, frame.origin);
  return [
    dot(q, normal) / speed,
    Math.atan2(dot(q, frame.v), dot(q, frame.u)),
  ];
}
