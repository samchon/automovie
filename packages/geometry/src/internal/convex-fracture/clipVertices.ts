import { type IPoint } from "./IPoint";
import { type IPlane } from "./IPlane";
import { intersect } from "./intersect";
import { side } from "./side";
import { pointKey } from "./pointKey";

export function clipVertices(
  planes: readonly IPlane[],
  corners: readonly IPoint[],
  plane: IPlane,
  outside: number,
): IPoint[] {
  const vertices: Map<string, IPoint> = new Map();
  function keep(point: IPoint): void {
    vertices.set(pointKey(point), point);
  }
  for (let i: number = 0; i < corners.length; i++)
    if (i < outside || (i > outside && side(plane, corners[i]!) <= 0))
      keep(corners[i]!);
  for (let i: number = 0; i < planes.length; i++)
    for (let j: number = i + 1; j < planes.length; j++) {
      const point: IPoint | undefined = intersect(
        plane,
        planes[i]!,
        planes[j]!,
      );
      if (point === undefined) continue;
      if (
        planes.every((boundary: IPlane): boolean => side(boundary, point) <= 0)
      )
        keep(point);
    }
  return [...vertices.values()];
}
