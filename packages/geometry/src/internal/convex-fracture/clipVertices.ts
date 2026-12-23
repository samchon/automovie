import { type ICorner } from "./ICorner";
import { type IPlane } from "./IPlane";
import { type IPoint } from "./IPoint";
import { intersect } from "./intersect";
import { pointKey } from "./pointKey";
import { side } from "./side";

/**
 * Cut a convex cell by a plane and keep the part behind it.
 *
 * Two corners that share two planes of different direction bound an edge. An
 * edge with one end behind the plane and one in front gives a new corner, which
 * lies on the planes of that edge and on the cut.
 */
export function clipVertices(
  planes: readonly IPlane[],
  corners: readonly ICorner[],
  plane: IPlane,
): ICorner[] {
  const sides: number[] = corners.map((corner: ICorner): number =>
    side(plane, corner.point),
  );
  const kept: ICorner[] = [];
  for (const [index, corner] of corners.entries())
    if (sides[index]! < 0) kept.push(corner);
    else if (sides[index] === 0)
      kept.push({ point: corner.point, planes: [...corner.planes, plane] });
  const order: ReadonlyMap<IPlane, number> = new Map(
    planes.map((boundary: IPlane, index: number): [IPlane, number] => [
      boundary,
      index,
    ]),
  );
  const added: Map<string, { rank: number; corner: ICorner }> = new Map();
  for (const [i, inner] of corners.entries()) {
    if (sides[i]! >= 0) continue;
    for (const [j, outer] of corners.entries()) {
      if (sides[j]! <= 0) continue;
      const shared: IPlane[] = inner.planes
        .filter((boundary: IPlane): boolean => outer.planes.includes(boundary))
        .sort(
          (a: IPlane, b: IPlane): number => order.get(a)! - order.get(b)!,
        );
      for (let k: number = 1; k < shared.length; k++) {
        const point: IPoint | undefined = intersect(
          plane,
          shared[0]!,
          shared[k]!,
        );
        if (point === undefined) continue;
        added.set(pointKey(point), {
          rank: order.get(shared[0]!)! * planes.length + order.get(shared[k]!)!,
          corner: { point, planes: [...shared, plane] },
        });
        break;
      }
    }
  }
  return [
    ...kept,
    ...[...added.values()]
      .sort((a, b): number => a.rank - b.rank)
      .map(({ corner }): ICorner => corner),
  ];
}
