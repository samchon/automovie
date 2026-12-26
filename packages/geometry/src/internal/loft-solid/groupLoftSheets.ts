import type { ILoftCell } from "./ILoftCell";
import type { ILoftCrossing } from "./ILoftCrossing";
import { atan2Binary64 } from "../binary64/binary64Operations";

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
): { sheets: number[][]; count: number } {
  // Corners count through all crossings. That of a mirrored cell is the one of
  // the cell itself, which lies around the same edge.
  let total: number = 0;
  const corners: number[][] = crossings.map(({ cells: around }) => {
    const own: Map<number, number> = new Map();
    for (const { cell, mirrored } of around)
      if (!mirrored) own.set(cell, total++);
    return around.map(({ cell }) => own.get(cell)!);
  });
  // Lines of the surface on every side between two cells.
  const sides: Map<number, ISide> = new Map();
  crossings.forEach(({ cells: around }, crossing) =>
    around.forEach((one, i) => {
      const j: number = (i + 1) % around.length;
      const two: ILoftCrossing["cells"][number] = around[j]!;
      // The reflection of this side has the same lines.
      if (one.mirrored && two.mirrored) return;
      const [low, high] = one.cell < two.cell ? [i, j] : [j, i];
      const key: number = around[low]!.cell * cells.length + around[high]!.cell;
      let side: ISide | undefined = sides.get(key);
      if (!side)
        sides.set(key, (side = { cells: [around[low]!.cell, around[high]!.cell], ends: [] }));
      side.ends.push({ crossing, corners: [corners[crossing]![low]!, corners[crossing]![high]!] });
    }));
  const parted: ISide[] = [];
  for (const side of sides.values())
    if (side.ends.length > 2) {
      order(side, cells, crossings, filled);
      parted.push(side);
    }

  const parent: Int32Array = new Int32Array(total);
  const find = (corner: number): number => {
    while (parent[corner] !== corner) {
      const above: number = parent[parent[corner]!]!;
      parent[corner] = above;
      corner = above;
    }
    return corner;
  };
  for (let busy: boolean = true; busy;) {
    busy = false;
    for (let corner = 0; corner < total; ++corner) parent[corner] = corner;
    for (const { ends } of sides.values())
      for (let i = 0; i + 1 < ends.length; i += 2)
        for (const k of [0, 1] as const)
          parent[find(ends[i]!.corners[k])] =
          find(ends[i + 1]!.corners[k]);
    // Two lines that change their ends part one sheet of each cell in two, and join
    // none, so this comes to an end. What the cell's other sides need is known after
    // that only.
    const touched: Set<number> = new Set();
    for (const { cells: beside, ends } of parted) {
      if (beside.some((cell) => touched.has(cell))) continue;
      const lines: Map<string, number> = new Map();
      for (let i = 0; i < ends.length; i += 2) {
        const between: string = ends[i]!.corners.map(find).join();
        const other: number | undefined = lines.get(between);
        if (other === undefined) {
          lines.set(between, i);
          continue;
        }
        [ends[i + 1], ends[other + 1]] = [ends[other + 1]!, ends[i + 1]!];
        busy = true;
        for (const cell of beside) touched.add(cell);
        break;
      }
    }
  }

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
