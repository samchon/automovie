import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelShapeExtrusion,
  IAutoMovieTransform,
} from "@automovie/interface";

import { outlinePoints } from "../model-form/outlinePoints";
import { planarCuts } from "../model-form/planarCuts";
import { facing } from "../rigid-transforms/transform/facing";

/** Centre the contact frame on the solid bridge adjoining the nominated side of an opening. */
export function extrusionLimb(
  shape: IAutoMovieModelShapeExtrusion, { hole, side, face }: IAutoMovieModelAnchor.ILimb,
): { frame: IAutoMovieTransform; length: number; aperture: number } {
  const { depth } = shape;
  if (depth === undefined)
    throw new RangeError("An opening bridge requires an extrusion along a straight depth");
  const opening = shape.holes?.[hole];
  if (!opening) throw new RangeError(`Missing extrusion opening ${hole}`);
  const points = outlinePoints(opening);
  const axis = side.startsWith("x-") ? "x" : "y";
  const along = axis === "x" ? "y" : "x";
  let low = Infinity;
  let high = -Infinity;
  for (const p of points) {
    low = Math.min(low, p[along]);
    high = Math.max(high, p[along]);
  }
  const at = low + (high - low) / 2;
  const cuts = planarCuts(points, axis, at);
  if (cuts.length !== 2)
    throw new RangeError("An opening bridge needs one unambiguous opening at midspan");
  const positive = side.endsWith("max");
  const inner = cuts[positive ? 1 : 0]!;
  const outer = planarCuts(outlinePoints(shape.outer), axis, at);
  const edge = positive
    ? outer.find((p) => p > inner)
    : outer.reverse().find((p) => p < inner);
  if (edge === undefined)
    throw new RangeError("The opening bridge has no matching outer edge");
  for (const other of shape.holes ?? [])
    if (other !== opening && planarCuts(outlinePoints(other), axis, at)
      .some((p) => p > Math.min(inner, edge) && p < Math.max(inner, edge)))
      throw new RangeError("Another opening interrupts the selected bridge");
  const z = face === "z-min" ? -1 : 1;
  const point = { x: at, y: at, z: z * depth / 2 };
  point[axis] = (edge + inner) / 2;
  return {
    frame: facing(
      point,
      { x: 0, y: 0, z },
      { x: Number(along === "x"), y: Number(along === "y"), z: 0 },
    ),
    length: high - low,
    aperture: 2 * (Math.abs(edge - inner) + depth) / Math.PI,
  };
}
