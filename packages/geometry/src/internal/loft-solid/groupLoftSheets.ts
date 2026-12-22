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
 * lines of the same side, four faces would share an edge. The other way of
 * joining parts the sheets there.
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
  // Corners count through all crossings.
  const starts: number[] = [];
  let total: number = 0;
  for (const { cells: around } of crossings) {
    starts.push(total);
    total += around.length;
  }
  // Lines of the surface on every side between two cells.
  const sides: Map<number, ISide> = new Map();
  crossings.forEach(({ cells: around }, crossing) =>
    around.forEach((cell, i) => {
      const j: number = (i + 1) % around.length;
      const other: number = around[j]!;
      const [low, high] = cell < other ? [i, j] : [j, i];
      const key: number = around[low]! * cells.length + around[high]!;
      let side: ISide | undefined = sides.get(key);
      if (!side) sides.set(key, (side = { cells: [around[low]!, around[high]!], ends: [], turned: false }));
      side.ends.push({ crossing, corners: [starts[crossing]! + low, starts[crossing]! + high] });
    }));
  const parted: ISide[] = [];
  for (const side of sides.values())
    if (side.ends.length > 2) {
      order(side, cells, crossings, filled);
      parted.push(side);
    }

  const parent: Int32Array = new Int32Array(total);
  const find = (corner: number): number => {
    while (parent[corner] !== corner) corner = parent[corner] = parent[parent[corner]!]!;
    return corner;
  };
  for (let busy: boolean = true; busy;) {
    busy = false;
    for (let corner = 0; corner < total; ++corner) parent[corner] = corner;
    for (const { ends } of sides.values())
      for (let i = 0; i + 1 < ends.length; i += 2)
        for (const k of [0, 1] as const) parent[find(ends[i]!.corners[k])] = find(ends[i + 1]!.corners[k]);
    // Turning a side parts one sheet of each of its cells in two. What the
    // cell's other sides need is known after that only.
    const touched: Set<number> = new Set();
    for (const side of parted) {
      if (side.turned || side.cells.some((cell) => touched.has(cell))) continue;
      const lines: Set<string> = new Set();
      for (let i = 0; i < side.ends.length; i += 2)
        lines.add(side.ends[i]!.corners.map(find).join());
      if (lines.size === side.ends.length / 2) continue;
      side.ends.push(side.ends.shift()!);
      side.turned = busy = true;
      for (const cell of side.cells) touched.add(cell);
    }
  }

  const numbers: Map<number, number> = new Map();
  const sheets: number[][] = crossings.map(({ cells: around }, crossing) =>
    around.map((_, i) => {
      const root: number = find(starts[crossing]! + i);
      let sheet: number | undefined = numbers.get(root);
      if (sheet === undefined) numbers.set(root, (sheet = numbers.size));
      return sheet;
    }));
  return { sheets, count: numbers.size };
}

/** Side between two cells. Its ends form a line two by two. */
interface ISide {
  cells: [number, number];
  ends: { crossing: number; corners: [number, number] }[];
  /** Whether the ends are joined against the middle of the side. */
  turned: boolean;
}

/** Order the crossings around a side so that its lines leave the middle whole. */
function order(
  side: ISide,
  cells: readonly ILoftCell[],
  crossings: readonly ILoftCrossing[],
  filled: (cell: ILoftCell, x: number, y: number, z: number) => boolean,
): void {
  const [one, two] = side.cells.map((cell) => cells[cell]!) as [ILoftCell, ILoftCell];
  const [small, large] = one.size <= two.size ? [one, two] : [two, one];
  const across: number = [0, 1, 2].findIndex((a) =>
    small.corner[a]! + small.size === large.corner[a]! || large.corner[a]! + large.size === small.corner[a]!);
  const middle: [number, number, number] = [0, 1, 2].map((a) =>
    a !== across ? small.corner[a]! + small.size / 2
    : small.corner[a]! < large.corner[a]! ? large.corner[a]! : small.corner[a]!) as [number, number, number];
  const [u, v] = [(across + 1) % 3, (across + 2) % 3];
  const angle = (crossing: number): number => {
    const { from, axis, size } = crossings[crossing]!;
    return Math.atan2(
      from[v]! + (axis === v ? size / 2 : 0) - middle[v]!, from[u]! + (axis === u ? size / 2 : 0) - middle[u]!,
    );
  };
  side.ends.sort((a, b) => angle(a.crossing) - angle(b.crossing));
  // The rim after the first crossing, turning from u to v.
  const { from, axis, inside } = crossings[side.ends[0]!.crossing]!;
  const rising: boolean = axis === v ? from[u]! > middle[u]! : from[v]! < middle[v]!;
  const after: boolean = rising ? !inside : inside;
  if (after === filled(small, ...middle)) side.ends.push(side.ends.shift()!);
}
