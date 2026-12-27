import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { LOFT_ROOM } from "./LOFT_ROOM";

/**
 * Find the closed pieces of a contour that the cells cannot tell the form of.
 *
 * A body gets a piece of its own from a single corner of a cell that happens to lie in
 * it. If the piece stays below one cell along every axis, a step of the grid makes it
 * come and go, and its few faces have no form. A pocket that rounds and walls seal off
 * inside of a body is such a piece already where no ball that always holds a corner fits
 * into it, however long it is. A thin body outside keeps its faces, for its maker drew it.
 *
 * @param mesh Closed triangles, turning counterclockwise as seen from outside.
 *   `cells` holds the size of the cell of every vertex.
 * @returns The vertices of every such piece, a list for each.
 */
export function findLoftCrumbs({ positions, indices, cells }: {
  readonly positions: readonly number[];
  readonly indices: readonly number[];
  readonly cells: readonly number[];
}): number[][] {
  const parent: Int32Array = Int32Array.from(cells, (_, id) => id);
  const find = (id: number): number => {
    while (parent[id] !== id) {
      const above: number = parent[parent[id]!]!;
      parent[id] = above;
      id = above;
    }
    return id;
  };
  for (let i: number = 0; i < indices.length; i += 3) {
    parent[find(indices[i + 1]!)] = find(indices[i]!);
    parent[find(indices[i + 2]!)] = find(indices[i]!);
  }
  const pieces: Map<number, IPiece> = new Map();
  for (const id of new Set(indices)) {
    const root: number = find(id);
    let piece: IPiece | undefined = pieces.get(root);
    if (!piece)
      pieces.set(root, (piece = { ids: [], cell: 0, low: [Infinity, Infinity, Infinity], high: [-Infinity, -Infinity, -Infinity], area: 0, volume: 0 }));
    piece.ids.push(id);
    piece.cell = Math.max(piece.cell, cells[id]!);
    for (let a: number = 0; a < 3; ++a) {
      piece.low[a] = Math.min(piece.low[a]!, positions[3 * id + a]!);
      piece.high[a] = Math.max(piece.high[a]!, positions[3 * id + a]!);
    }
  }
  if (pieces.size < 2) return [...pieces.values()].filter(isSmall).map(({ ids }) => ids);
  for (let i: number = 0; i < indices.length; i += 3) {
    const piece: IPiece = pieces.get(find(indices[i]!))!;
    // Seen from a corner of the piece, which keeps the digits.
    const [a, b, c] = [0, 1, 2].map((k) =>
      piece.low.map((v, axis) => positions[3 * indices[i + k]! + axis]! - v)) as [number[], number[], number[]];
    const [u, v]: [number[], number[]] = [b.map((n, k) => n - a[k]!), c.map((n, k) => n - a[k]!)];
    const [x, y, z]: [number, number, number] = [
      u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!,
    ];
    piece.area += hypotBinary64(x, y, z) / 2;
    piece.volume += (a[0]! * x + a[1]! * y + a[2]! * z) / 6;
  }
  return [...pieces.values()]
    .filter((piece) => isSmall(piece)
      // A ball of radius r in a body that bulges everywhere leaves it a volume of at least r / 3 times its area.
      || (piece.volume < 0 && -3 * piece.volume < LOFT_ROOM * piece.cell * piece.area))
    .map(({ ids }) => ids);
}

function isSmall({ low, high, cell }: IPiece): boolean {
  return low.every((v, a) => high[a]! - v < cell);
}

interface IPiece {
  readonly ids: number[];
  /** Size of its largest cell. */
  cell: number;
  readonly low: number[];
  readonly high: number[];
  area: number;
  /** Less than nothing for a pocket, whose faces look inward. */
  volume: number;
}
