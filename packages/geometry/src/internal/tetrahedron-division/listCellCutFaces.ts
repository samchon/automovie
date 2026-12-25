import { CELL_CUT_HEIGHT } from "./CELL_CUT_HEIGHT";
import type { CellMesh } from "./CellMesh";
import type { ICellCutPlanes } from "./ICellCutPlanes";
import { findSectionBound } from "./findSectionBound";

/**
 * List the faces between two cells that lie in the area that was swept, and the sides at which all cuts end inside the matter.
 *
 * Such a face has a cell on each side of the surface. A cell that lies flat in the surface, with all four corners on it, counts as above it, so the
 * cut goes around it on one side. At a side on the outside of the matter a cut does not end, and neither does it where it goes on in
 * the last one.
 */
export function listCellCutFaces(
  { cells, heights, faces: held, front }: CellMesh,
  inward: ICellCutPlanes.IInward | null,
): { readonly cut: Uint32Array; readonly front: readonly (readonly number[])[] } {
  const faces: Map<string, ICellFace> = new Map();
  for (let at: number = 0; at < cells.length; at += 4)
    for (let left: number = 0; left < 4; ++left) {
      const points: readonly number[] = [0, 1, 2, 3].filter((corner) => corner !== left).map(
        (corner) => cells[at + corner]!,
      );
      const key: string = nameOf(points);
      const own: ICellFace | undefined = faces.get(key);
      if (own === undefined) faces.set(key, { points, cells: [at / 4] });
      else own.cells.push(at / 4);
    }
  const known: ReadonlySet<string> = new Set(held.map(nameOf));
  const cut: (readonly number[])[] = [];
  for (const [key, { points, cells: beside }] of faces) {
    if (
      beside.length !== 2 ||
      known.has(key) ||
      points.some((point) => heights[5 * point + CELL_CUT_HEIGHT.Surface] !== 0)
    )
      continue;
    if (isBelow(beside[0]!) === isBelow(beside[1]!)) continue;
    if (
      findSectionBound(points.flatMap((point) => heights.slice(5 * point, 5 * point + 5)), inward) ===
      "in"
    )
      cut.push([...points].sort((
      a,
      b,
    ) => a - b));
  }
  cut.sort(
    (one, other) => one[0]! - other[0]! || one[1]! - other[1]! || one[2]! - other[2]!,
  );

  const outside: ReadonlySet<string> = new Set(
    [...faces.values()].filter(({ cells: beside }) => beside.length === 1).flatMap(
      ({ points }) => sidesOf(points).map(nameOf),
    ),
  );
  /** Each side that borders the cuts. One that was the front and borders a new face lies within them now. */
  const ends: Map<string, readonly number[]> = new Map(
    front.map((side) => [nameOf(side), side]),
  );
  const border: Map<string, readonly number[]> = new Map();
  for (const side of cut.flatMap(sidesOf)) toggle(border, side);
  for (const [key, side] of border)
    if (ends.has(key) || !outside.has(key)) toggle(ends, side);
  return {
    cut: Uint32Array.from(cut.flat()),
    front: [...ends.values()].map((side) => [...side].sort((a, b) => a - b)).sort(
      (one, other) => one[0]! - other[0]! || one[1]! - other[1]!,
    ),
  };

  function isBelow(cell: number): boolean {
    for (let at: number = 4 * cell; at < 4 * cell + 4; ++at) {
      const height: number = heights[5 * cells[at]! + CELL_CUT_HEIGHT.Surface]!;
      if (height !== 0) return height < 0;
    }
    return false;
  }
}

/** A face with the cells that have it. */
interface ICellFace {
  readonly points: readonly number[];
  readonly cells: number[];
}

function toggle(
  sides: Map<string, readonly number[]>,
  side: readonly number[],
): void {
  const key: string = nameOf(side);
  if (!sides.delete(key)) sides.set(key, side);
}
function sidesOf(
  [a, b, c]: readonly number[],
): readonly (readonly [number, number])[] {
  return [
    [a!, b!],
    [b!, c!],
    [c!, a!],
  ];
}
/** One name for a face or a side, whatever its order. */
function nameOf(points: readonly number[]): string {
  return [...points].sort((a, b) => a - b).join("/");
}
