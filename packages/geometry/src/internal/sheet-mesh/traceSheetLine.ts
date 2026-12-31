import type { IAutoMovieVector3 } from "@automovie/interface";

import { normalize, prepareLerp, subtract } from "../vectors/vector3";
import type { ISheetLine } from "./ISheetLine";
import type { ISheetNet } from "./ISheetNet";
import type { ISheetSnap } from "./ISheetSnap";
import { flatOf } from "./flatOf";
import { listRimNeighbours } from "./listRimNeighbours";
import { listSheetNeighbours } from "./listSheetNeighbours";
import { moveSheetPoint } from "./moveSheetPoint";
import { readAlongLine } from "./readAlongLine";
import { shiftBesideLine } from "./shiftBesideLine";

/**
 * Make the edges of the mesh follow a line between two of its points, and list the points on it in
 * order, or answer `null` when the triangles of the piece do not reach from one end to the other.
 *
 * From each point the line goes on to a neighbour that lies on it. Where it crosses an edge instead,
 * the nearer end of the edge moves onto the line when the triangles around it allow it, and
 * otherwise the edge is divided. Only triangles that the line crosses are divided, with those across
 * the divided edges.
 *
 * @param fixed Points that may not move. The points of the line join them.
 */
export function traceSheetLine(
  net: ISheetNet,
  line: ISheetLine,
  fixed: Set<number>,
  snap: ISheetSnap,
): readonly number[] | null {
  const { points, cells }: ISheetNet = net;
  const { piece, form, ends }: ISheetLine = line;
  const [start, end] = ends;
  const chain: number[] = [start];
  fixed.add(start).add(end);
  while (chain[chain.length - 1] !== end) {
    const next: number | null = goOn(chain[chain.length - 1]!);
    if (next === null) return null;
    chain.push(next);
    fixed.add(next);
  }
  return chain;

  function goOn(at: number): number | null {
    const beside: readonly number[] = listSheetNeighbours(net, at, piece);
    if (beside.includes(end)) return end;
    const alongOf = (point: number): number =>
      readAlongLine(line, points[point]!).along;
    const offOf = (point: number): number =>
      Math.abs(readAlongLine(line, points[point]!).beside);
    const [known]: readonly number[] = beside
      .filter(
        (point: number): boolean =>
          alongOf(point) > alongOf(at) &&
          alongOf(point) < alongOf(end) &&
          offOf(point) <=
            (listRimNeighbours(net, point).length > 0 ? snap.rim : snap.inner),
      )
      .sort((a: number, b: number): number => alongOf(a) - alongOf(b));
    if (known !== undefined) return known;

    // A point on the line may lie beside it within the snap, so the rest is aimed at the end anew.
    const from: IAutoMovieVector3 = flatOf(form, points[at]!);
    const ray: Pick<ISheetLine, "form" | "from" | "way"> = {
      form,
      from,
      way: normalize(subtract(flatOf(form, points[end]!), from)),
    };
    for (const cell of net.around(at)) {
      if (cells[cell]!.piece !== piece) continue;
      const [a, b]: readonly number[] = cells[cell]!.corners.filter(
        (corner: number): boolean => corner !== at,
      );
      const one = readAlongLine(ray, points[a!]!);
      const other = readAlongLine(ray, points[b!]!);
      if (one.beside === 0 && one.along > 0) return a!;
      if (other.beside === 0 && other.along > 0) return b!;
      if (one.beside * other.beside >= 0) continue;
      const share: number = one.beside / (one.beside - other.beside);
      if (one.along + (other.along - one.along) * share <= 0) continue;
      const moved: number | undefined = [a!, b!]
        .sort((p: number, q: number): number => offOf(p) - offOf(q))
        .find(
          (point: number): boolean =>
            !fixed.has(point) &&
            moveSheetPoint(
              net,
              point,
              shiftBesideLine(
                line,
                points[point]!,
                0,
                -readAlongLine(line, points[point]!).beside,
              ),
              snap.longest,
              snap.rounding,
            ),
        );
      return (
        moved ??
        net.splitEdge(a!, b!, prepareLerp(points[a!]!, points[b!]!)(share))
      );
    }
    return null;
  }
}
