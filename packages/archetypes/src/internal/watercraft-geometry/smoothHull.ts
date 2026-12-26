import type {
  IAutoMovieConstructionLoft,
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";

type Bound<Value, D extends string> = IAutoMovieModelDeclaration.IBind<Value, D>;
type Sections<D extends string> = readonly (readonly Bound<IAutoMovieVector3, D>[])[];

/**
 * A hull's wall whose sections run smoothly through the declared corners between its rims.
 *
 * @param outer Sections of the outer face at increasing Z.
 * @param inner The same corners on the inner face.
 */
export function smoothHull<D extends string>(
  outer: Sections<D>,
  inner: Sections<D>,
): Bound<IAutoMovieConstructionLoft, D> {
  const face = (points: Sections<D>[number]) => points.map(({ x, y }, order) => ({
    point: [y, x] as const,
    ...(order === 0 || order === points.length - 1 ? { corner: true } : {}),
  }));
  return Sketch.loft<D>(
    outer.map((points, station) =>
      Sketch.section<D>(points[0]!.z, [...face(points), ...face(inner[station]!).reverse()])),
    { type: "straight", origin: { x: 0, y: 0, z: 0 }, u: { x: 0, y: 1, z: 0 }, v: { x: 1, y: 0, z: 0 } },
  );
}
