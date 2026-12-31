import type { IAutoMovieVector3 } from "@automovie/interface";

import { mean, normalize, subtract } from "../vectors/vector3";
import type { ISheetChain } from "./ISheetChain";
import type { ISheetNet } from "./ISheetNet";
import { flatOf } from "./flatOf";
import { insertOnRows } from "./insertOnRows";
import { measureCellHeight } from "./measureCellHeight";
import { readAlongLine } from "./readAlongLine";
import { shiftBesideLine } from "./shiftBesideLine";

/**
 * Give each held line of a mesh triangles that are held whole, and list the points held on it.
 *
 * A clamp needs a triangle with three held corners to keep the slope of the sheet. Held cells would
 * move the bend a cell away from the line. So the points inside the line are doubled `gap` metres to
 * one side of it, and the narrow lens between the two rows is filled with held triangles. The ends
 * of the line stay single, so no narrow triangle reaches past a hold that ends inside the sheet. On
 * the other side of the line the cells border the lens at the line itself. The outline and the area
 * stay as they are.
 *
 * An edge on two lines belongs to the first of them, and a point where two lines meet stays single.
 * An edge between two single points is halved first, so that each edge borders a held triangle. Where
 * a triangle is too low to give way by `gap`, the cell beside the edge is held whole instead.
 *
 * @param chains Points of the mesh along each line, in order. A halved edge puts its new point in.
 * @returns Held points of each line.
 */
export function clampSheetLines(
  net: ISheetNet,
  chains: readonly ISheetChain[],
  gap: number,
): readonly (readonly number[])[] {
  const { points, cells }: ISheetNet = net;
  const rows: number[][] = chains.map(({ row }): number[] => [...row]);
  const owners: Map<string, number> = new Map();
  const lines: Map<number, Set<number>> = new Map();
  for (const [index, row] of rows.entries())
    for (const [a, b] of edgesOf(row))
      if (!owners.has(keyOf(a, b))) own(index, a, b);
  for (const [index, row] of rows.entries())
    for (const [a, b] of edgesOf(row))
      if (
        owners.get(keyOf(a, b)) === index &&
        !isInside(index, a) &&
        !isInside(index, b)
      )
        halve(index, a, b);

  const doubles: Map<number, number> = new Map();
  const whole: Map<string, number> = new Map();
  for (const [index, row] of rows.entries()) clamp(index, row);
  return rows.map((row: readonly number[]): readonly number[] => [
    ...new Set([
      ...row.flatMap((point: number): readonly number[] => {
        const double: number | undefined = doubles.get(point);
        return double === undefined ? [point] : [point, double];
      }),
      ...edgesOf(row).flatMap(([a, b]): readonly number[] => {
        const corner: number | undefined = whole.get(keyOf(a, b));
        return corner === undefined ? [] : [corner];
      }),
    ]),
  ]);

  function own(index: number, a: number, b: number): void {
    owners.set(keyOf(a, b), index);
    for (const point of [a, b])
      lines.set(point, (lines.get(point) ?? new Set<number>()).add(index));
  }

  /** Whether a point has two edges of a line and lies on no other one. */
  function isInside(index: number, point: number): boolean {
    const row: readonly number[] = rows[index]!;
    const at: number = row.indexOf(point);
    return (
      at > 0 &&
      at < row.length - 1 &&
      lines.get(point)!.size === 1 &&
      owners.get(keyOf(row[at - 1]!, point)) === index &&
      owners.get(keyOf(point, row[at + 1]!)) === index
    );
  }

  function halve(index: number, a: number, b: number): void {
    const middle: number = net.splitEdge(a, b, mean([points[a]!, points[b]!]));
    insertOnRows(rows, a, b, middle);
    own(index, a, middle);
    own(index, middle, b);
  }

  function clamp(index: number, row: readonly number[]): void {
    const { piece, form }: ISheetChain = chains[index]!;
    const sides: readonly ISide[] = [row, [...row].reverse()].map(readSide);
    const { list, fans }: ISide = sides.reduce((best: ISide, one: ISide): ISide =>
      one.fans.size > best.fans.size ||
      (one.fans.size === best.fans.size && one.room > best.room)
        ? one
        : best,
    );
    const from: IAutoMovieVector3 = flatOf(form, points[list[0]!]!);
    const way: IAutoMovieVector3 = normalize(
      subtract(flatOf(form, points[list[list.length - 1]!]!), from),
    );
    // All triangles of a piece wind alike, so all along the list lie on the side of the first.
    const shift: number = Math.sign(
      [...fans].slice(0, 1).reduce((_: number, [point, fan]): number => {
        const before: number = list[list.indexOf(point) - 1]!;
        const start: IAutoMovieVector3 = flatOf(form, points[before]!);
        return readAlongLine(
          {
            form,
            from: start,
            way: normalize(subtract(flatOf(form, points[point]!), start)),
          },
          points[thirdOf(fan[0]!, before, point)]!,
        ).beside;
      }, 0),
    ) * gap;
    for (const [point, fan] of fans)
      doubles.set(
        point,
        net.detach(
          point,
          fan,
          shiftBesideLine({ form, way }, points[point]!, 0, shift),
        ),
      );
    for (const [a, b] of edgesOf(list)) {
      if (owners.get(keyOf(a, b)) !== index) continue;
      const first: number | undefined = fans.has(a) ? doubles.get(a) : undefined;
      const second: number | undefined = fans.has(b) ? doubles.get(b) : undefined;
      if (second !== undefined) net.add(piece, [a, b, second]);
      if (first !== undefined) net.add(piece, [a, second ?? b, first]);
      if (first === undefined && second === undefined) {
        const cell: number = cellOn(a, b) ?? cellOn(b, a)!;
        whole.set(keyOf(a, b), thirdOf(cell, a, b));
      }
    }

    /** Read which points can be doubled on the side of the triangles that run along a list. */
    function readSide(list: readonly number[]): ISide {
      const fans: Map<number, readonly number[]> = new Map();
      let room: number = Infinity;
      for (const [at, point] of list.entries()) {
        if (!isInside(index, point)) continue;
        const fan: readonly number[] | null = fanOf(
          list[at - 1]!,
          point,
          list[at + 1]!,
        );
        if (fan === null) continue;
        const height: number = Math.min(
          ...fan.flatMap((cell: number): readonly number[] =>
            cells[cell]!.corners.map((corner: number): number =>
              measureCellHeight(net, cell, corner),
            ),
          ),
        );
        // Each corner of a triangle moves by a gap at most, and all of them to the same side.
        if (height < 2 * gap) continue;
        room = Math.min(room, height);
        fans.set(point, fan);
      }
      return { list, fans, room };
    }

    /** Triangles around a point from the one along its edge before to the one along its edge after. */
    function fanOf(
      before: number,
      point: number,
      after: number,
    ): readonly number[] | null {
      const fan: number[] = [];
      for (let from: number = before; from !== after; ) {
        const cell: number | undefined = cellOn(from, point);
        if (cell === undefined) return null;
        fan.push(cell);
        from = thirdOf(cell, from, point);
      }
      return fan;
    }

    /** Triangle of the piece that runs along an edge from its first point to its second. */
    function cellOn(a: number, b: number): number | undefined {
      return net.on(a, b).find((cell: number): boolean => {
        const own: ISheetNet.ICell = cells[cell]!;
        return (
          own.piece === piece &&
          own.corners[(own.corners.indexOf(a) + 1) % 3] === b
        );
      });
    }
  }

  function thirdOf(cell: number, a: number, b: number): number {
    return cells[cell]!.corners.find(
      (corner: number): boolean => corner !== a && corner !== b,
    )!;
  }
}

interface ISide {
  readonly list: readonly number[];
  readonly fans: ReadonlyMap<number, readonly number[]>;
  readonly room: number;
}

function edgesOf(row: readonly number[]): readonly (readonly [number, number])[] {
  return row
    .slice(1)
    .map((to: number, index: number): readonly [number, number] => [row[index]!, to]);
}

function keyOf(a: number, b: number): string {
  return `${Math.min(a, b)},${Math.max(a, b)}`;
}
