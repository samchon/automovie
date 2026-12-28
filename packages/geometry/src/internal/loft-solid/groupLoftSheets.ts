import { atan2Binary64 } from "../binary64/binary64Operations";
import type { ILoftCell } from "./ILoftCell";
import type { ILoftCrossing } from "./ILoftCrossing";

/**
 * Tell apart the sheets of the surface that pass through one cell. Every
 * crossing gets the number of its sheet in each of its cells, in their order.
 *
 * The surface leaves a cell through its sides, along lines from one crossing on
 * the rim of a side to another. Crossings that such lines join belong to one
 * sheet. A side with four crossings or more can be joined in two ways. Its
 * middle decides, for both cells alike, so that the sheets on both sides
 * continue each other. Where one sheet on either side would then hold two
 * lines of the same side, four faces would share an edge. Those two lines then
 * change their ends, which parts the sheets there and leaves all other lines.
 *
 * A mirrored cell has the sheets of the cell that it reflects.
 *
 * @reference Nielson 2004, "Dual Marching Cubes": one vertex for each sheet.
 * @reference Wenger 2013, "Isosurfaces: Geometry, Topology, and Algorithms",
 *   section 3.5: a doubled edge parts when its ambiguous side is joined the other way.
 */
export function groupLoftSheets(
  cells: readonly ILoftCell[],
  crossings: readonly ILoftCrossing[],
  filled: (cell: ILoftCell, x: number, y: number, z: number) => boolean,
  observe?: (unions: number) => void,
): { sheets: number[][]; count: number } {
  // Corners count through all crossings. That of a mirrored cell is the one of
  // the cell itself, which lies around the same edge.
  let total: number = 0;
  const corners: number[][] = new Array<number[]>(crossings.length);
  const ownCells: number[] = [];
  const ownIds: number[] = [];
  for (let ci: number = 0; ci < crossings.length; ++ci) {
    const around = crossings[ci]!.cells;
    ownCells.length = 0;
    ownIds.length = 0;
    for (let k: number = 0; k < around.length; ++k) {
      const entry = around[k]!;
      if (!entry.mirrored) {
        let found: number = -1;
        for (let j: number = 0; j < ownCells.length; ++j) {
          if (ownCells[j] === entry.cell) {
            found = j;
            break;
          }
        }
        if (found >= 0) ownIds[found] = total++;
        else {
          ownCells.push(entry.cell);
          ownIds.push(total++);
        }
      }
    }
    const row: number[] = new Array<number>(around.length);
    for (let k: number = 0; k < around.length; ++k) {
      const c: number = around[k]!.cell;
      let id: number = 0;
      for (let j: number = 0; j < ownCells.length; ++j) {
        if (ownCells[j] === c) {
          id = ownIds[j]!;
          break;
        }
      }
      row[k] = id;
    }
    corners[ci] = row;
  }
  // Lines of the surface on every side between two cells.
  const sides: Map<number, ISide> = new Map();
  const cellCount: number = cells.length;
  for (let crossing: number = 0; crossing < crossings.length; ++crossing) {
    const around = crossings[crossing]!.cells;
    const cornerRow: number[] = corners[crossing]!;
    const len: number = around.length;
    for (let i: number = 0; i < len; ++i) {
      const j: number = i + 1 === len ? 0 : i + 1;
      const one = around[i]!;
      const two = around[j]!;
      // The reflection of this side has the same lines.
      if (one.mirrored && two.mirrored) continue;
      const low: number = one.cell < two.cell ? i : j;
      const high: number = one.cell < two.cell ? j : i;
      const lowCell: number = around[low]!.cell;
      const highCell: number = around[high]!.cell;
      const key: number = lowCell * cellCount + highCell;
      let side: ISide | undefined = sides.get(key);
      if (!side) {
        side = { cells: [lowCell, highCell], ends: [] };
        sides.set(key, side);
      }
      side.ends.push({ crossing, corners: [cornerRow[low]!, cornerRow[high]!] });
    }
  }
  const parted: ISide[] = [];
  const baseParent: Int32Array = new Int32Array(total);
  for (let corner: number = 0; corner < total; ++corner) baseParent[corner] = corner;
  const findIn = (arr: Int32Array, corner: number): number => {
    while (arr[corner] !== corner) {
      const above: number = arr[arr[corner]!]!;
      arr[corner] = above;
      corner = above;
    }
    return corner;
  };
  let unionCount: number = 0;
  // Pre-union all unambiguous sides once; they never change across disambiguation rounds.
  for (const side of sides.values()) {
    if (side.ends.length > 2) {
      order(side, cells, crossings, filled);
      parted.push(side);
    } else if (side.ends.length === 2) {
      const a = side.ends[0]!.corners;
      const b = side.ends[1]!.corners;
      baseParent[findIn(baseParent, a[0])] = findIn(baseParent, b[0]);
      baseParent[findIn(baseParent, a[1])] = findIn(baseParent, b[1]);
      ++unionCount;
    }
  }
  // Path-compress baseParent once so every subsequent round starts from flat roots.
  for (let corner: number = 0; corner < total; ++corner)
    baseParent[corner] = findIn(baseParent, corner);

  const parent: Int32Array = new Int32Array(total);
  const find = (corner: number): number => findIn(parent, corner);
  const numericLineKeys: boolean = total < 94906265;
  for (let busy: boolean = true; busy;) {
    busy = false;
    parent.set(baseParent);
    for (let p: number = 0; p < parted.length; ++p) {
      const { ends } = parted[p]!;
      for (let i: number = 0; i + 1 < ends.length; i += 2) {
        const a = ends[i]!.corners;
        const b = ends[i + 1]!.corners;
        parent[find(a[0])] = find(b[0]);
        parent[find(a[1])] = find(b[1]);
        ++unionCount;
      }
    }
    if (parted.length === 0) break;
    // Two lines that change their ends part one sheet of each cell in two, and join
    // none, so this comes to an end. What the cell's other sides need is known after
    // that only.
    const touched: Set<number> = new Set();
    for (let p: number = 0; p < parted.length; ++p) {
      const { cells: beside, ends } = parted[p]!;
      if (touched.has(beside[0]) || touched.has(beside[1])) continue;
      const lines: Map<number | string, number> = new Map();
      for (let i: number = 0; i < ends.length; i += 2) {
        const c0: number = find(ends[i]!.corners[0]);
        const c1: number = find(ends[i]!.corners[1]);
        const between: number | string = numericLineKeys
          ? c0 * total + c1
          : `${c0},${c1}`;
        const other: number | undefined = lines.get(between);
        if (other === undefined) {
          lines.set(between, i);
          continue;
        }
        [ends[i + 1], ends[other + 1]] = [ends[other + 1]!, ends[i + 1]!];
        busy = true;
        touched.add(beside[0]);
        touched.add(beside[1]);
        break;
      }
    }
  }
  observe?.(unionCount);

  const numbers: Map<number, number> = new Map();
  const sheets: number[][] = corners.map((around) =>
    around.map((corner) => {
      const root: number = find(corner);
      let sheet: number | undefined = numbers.get(root);
      if (sheet === undefined) numbers.set(root, (sheet = numbers.size));
      return sheet;
    }),
  );
  return { sheets, count: numbers.size };
}

/** Side between two cells. Its ends form a line two by two. */
interface ISide {
  /** A cell stands twice where the side parts it from its own reflection. */
  cells: [number, number];
  ends: { crossing: number; corners: [number, number] }[];
}

/** Order the crossings around a side so that its lines leave the middle whole. */
function order(
  side: ISide,
  cells: readonly ILoftCell[],
  crossings: readonly ILoftCrossing[],
  filled: (cell: ILoftCell, x: number, y: number, z: number) => boolean,
): void {
  const [one, two] = side.cells.map(
    (cell) => cells[cell]!,
  ) as [ILoftCell, ILoftCell];
  const [small, large] = one.size <= two.size ? [one, two] : [two, one];
  // Cells lie on the upper side of the plane that reflects them.
  const across: number = one === two ? 0 : [0, 1, 2].findIndex((a) =>
    small.corner[a]! + small.size === large.corner[a]! || large.corner[a]! + large.size === small.corner[a]!);
  const middle: [number, number, number] = [0, 1, 2].map((a) =>
    a !== across
      ? small.corner[a]! + small.size / 2
      : small.corner[a]! < large.corner[a]!
        ? large.corner[a]!
        : small.corner[a]!,
  ) as [number, number, number];
  const [u, v] = [(across + 1) % 3, (across + 2) % 3];
  const angle = (crossing: number): number => {
    const { from, axis, size } = crossings[crossing]!;
    return atan2Binary64(
      from[v]! + (axis === v ? size / 2 : 0) - middle[v]!,
      from[u]! + (axis === u ? size / 2 : 0) - middle[u]!,
    );
  };
  side.ends.sort((a, b) => angle(a.crossing) - angle(b.crossing));
  // The rim after the first crossing, turning from u to v.
  const { from, axis, inside } = crossings[side.ends[0]!.crossing]!;
  const rising: boolean = axis === v
    ? from[u]! > middle[u]!
    : from[v]! < middle[v]!;
  const after: boolean = rising ? !inside : inside;
  if (after === filled(small, ...middle)) side.ends.push(side.ends.shift()!);
}
