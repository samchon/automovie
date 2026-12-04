import type { IAutoMoviePhysicalShape, IAutoMovieVector3 } from "@automovie/interface";

/*
 * The points of a shape's core about its centre; none for a sphere.
 */
export function readGjkCorePoints(
  shape: IAutoMoviePhysicalShape,
): readonly IAutoMovieVector3[] | undefined {
  if (shape.kind === "sphere") return undefined;
  if (shape.kind === "capsule")
    return [
      { x: 0, y: -shape.halfLength, z: 0 },
      { x: 0, y: shape.halfLength, z: 0 },
    ];
  if (shape.kind === "box") {
    const h: IAutoMovieVector3 = shape.halfExtents;
    const points: IAutoMovieVector3[] = [];
    for (const x of [-h.x, h.x])
      for (const y of [-h.y, h.y])
        for (const z of [-h.z, h.z]) points.push({ x, y, z });
    return points;
  }
  if (shape.kind === "hull") return shape.points;
  shape satisfies never;
  throw new Error("Unknown physical shape kind");
}
