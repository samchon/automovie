import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILaidSheetSurface } from "./ILaidSheetSurface";
import type { ISheetNet } from "./ISheetNet";

/** Copy the triangles of a laid sheet so that a few of them can be changed. */
export function createSheetNet(
  { points: given, pieces }: ILaidSheetSurface,
): ISheetNet {
  const points: IAutoMovieVector3[] = [...given];
  const cells: ISheetNet.ICell[] = [];
  const rings: Set<number>[] = points.map((): Set<number> => new Set());
  for (const [piece, { triangles }] of pieces.entries())
    for (let at: number = 0; at < triangles.length; at += 3)
      add(piece, [triangles[at]!, triangles[at + 1]!, triangles[at + 2]!]);
  return { points, cells, around, on, add, splitEdge, splitCell, detach };

  function around(point: number): readonly number[] {
    return [...rings[point]!];
  }

  function on(a: number, b: number): readonly number[] {
    return around(a).filter((cell: number): boolean => rings[b]!.has(cell));
  }

  function add(piece: number, corners: ISheetNet.ICell["corners"]): void {
    for (const corner of corners) rings[corner]!.add(cells.length);
    cells.push({ piece, corners });
  }

  function change(cell: number, corners: ISheetNet.ICell["corners"]): void {
    const { piece, corners: old }: ISheetNet.ICell = cells[cell]!;
    for (const corner of old) rings[corner]!.delete(cell);
    for (const corner of corners) rings[corner]!.add(cell);
    cells[cell] = { piece, corners };
  }

  function addPoint(place: IAutoMovieVector3): number {
    rings.push(new Set());
    return points.push(place) - 1;
  }

  function splitEdge(a: number, b: number, place: IAutoMovieVector3): number {
    const own: readonly number[] = on(a, b);
    const middle: number = addPoint(place);
    for (const cell of own) {
      const { piece, corners }: ISheetNet.ICell = cells[cell]!;
      add(piece, swap(corners, a, middle));
      change(cell, swap(corners, b, middle));
    }
    return middle;
  }

  function splitCell(cell: number, place: IAutoMovieVector3): number {
    const { piece, corners: [a, b, c] }: ISheetNet.ICell = cells[cell]!;
    const middle: number = addPoint(place);
    change(cell, [a, b, middle]);
    add(piece, [b, c, middle]);
    add(piece, [c, a, middle]);
    return middle;
  }

  function detach(
    point: number,
    own: readonly number[],
    place: IAutoMovieVector3,
  ): number {
    const made: number = addPoint(place);
    for (const cell of own) change(cell, swap(cells[cell]!.corners, point, made));
    return made;
  }
}

function swap(
  [a, b, c]: ISheetNet.ICell["corners"],
  from: number,
  to: number,
): ISheetNet.ICell["corners"] {
  return [a === from ? to : a, b === from ? to : b, c === from ? to : c];
}
