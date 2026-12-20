import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanNail,
} from "@automovie/interface";

import { humanNailTabled } from "./humanNailTabled";

/**
 * Whether a point of the digit's skin belongs to the nail: inside the plate's
 * outline in the nail's plan and on the plate's side of the digit. The nail
 * is a relief of the digit's own face and owns no vertex of the mesh, so a
 * material finds its region by this.
 *
 * The outline is the one the bed is made from: the two edges, the proximal
 * half ellipse and the free edge. A point of the digit's underside lies
 * inside that plan as well, so the point must also stand over the plate's
 * back.
 *
 * @param point A point in the figure's frame, mm.
 */
export function humanNailOwns(
  nail: IAutoMovieHumanNail.INail,
  point: Readonly<AutoMovieVector3Tuple>,
): boolean {
  const { frame, plan }: IAutoMovieHumanNail.INail = nail;
  const d: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
    point,
    frame.origin,
  );
  const [x, y, z]: [number, number, number] = [
    AutoMovieGeometrySolidVector.dot(d, frame.distal),
    AutoMovieGeometrySolidVector.dot(d, frame.dorsal),
    AutoMovieGeometrySolidVector.dot(
      d,
      AutoMovieGeometrySolidVector.cross(frame.distal, frame.dorsal),
    ),
  ];
  if (x < plan.span[0] || x > humanNailTabled(plan.front, z) || y < plan.floor)
    return false;
  const [centre, deep, wide]: [number, number, number] = plan.bend;
  if (x < centre)
    return (
      Math.abs(z) <=
      wide * Math.sqrt(Math.max(0, 1 - ((centre - x) / deep) ** 2))
    );
  return Math.abs(z) <= humanNailTabled(plan.edges, x);
}
