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
  const seen: Uint8Array = new Uint8Array(cells.length);
  for (let i: number = 0; i < indices.length; ++i) {
    const id: number = indices[i]!;
    if (seen[id] !== 0) continue;
    seen[id] = 1;
    const root: number = find(id);
    let piece: IPiece | undefined = pieces.get(root);
    if (!piece)
      pieces.set(root, (piece = { ids: [], cell: 0, low: [Infinity, Infinity, Infinity], high: [-Infinity, -Infinity, -Infinity], area: 0, volume: 0 }));
    piece.ids.push(id);
    const cellSize: number = cells[id]!;
    if (cellSize > piece.cell) piece.cell = cellSize;
    const o: number = 3 * id;
    const x: number = positions[o]!;
    const y: number = positions[o + 1]!;
    const z: number = positions[o + 2]!;
    if (x < piece.low[0]!) piece.low[0] = x;
    if (y < piece.low[1]!) piece.low[1] = y;
    if (z < piece.low[2]!) piece.low[2] = z;
    if (x > piece.high[0]!) piece.high[0] = x;
    if (y > piece.high[1]!) piece.high[1] = y;
    if (z > piece.high[2]!) piece.high[2] = z;
  }
  if (pieces.size < 2) return [...pieces.values()].filter(isSmall).map(({ ids }) => ids);
  for (let i: number = 0; i < indices.length; i += 3) {
    const piece: IPiece = pieces.get(find(indices[i]!))!;
    if (isSmall(piece)) continue;
    // Seen from a corner of the piece, which keeps the digits.
    const lx: number = piece.low[0]!;
    const ly: number = piece.low[1]!;
    const lz: number = piece.low[2]!;
    const o0: number = 3 * indices[i]!;
    const o1: number = 3 * indices[i + 1]!;
    const o2: number = 3 * indices[i + 2]!;
    const ax: number = positions[o0]! - lx;
    const ay: number = positions[o0 + 1]! - ly;
    const az: number = positions[o0 + 2]! - lz;
    const ux: number = positions[o1]! - lx - ax;
    const uy: number = positions[o1 + 1]! - ly - ay;
    const uz: number = positions[o1 + 2]! - lz - az;
    const vx: number = positions[o2]! - lx - ax;
    const vy: number = positions[o2 + 1]! - ly - ay;
    const vz: number = positions[o2 + 2]! - lz - az;
    const cx: number = uy * vz - uz * vy;
    const cy: number = uz * vx - ux * vz;
    const cz: number = ux * vy - uy * vx;
    piece.area += hypotBinary64(cx, cy, cz) / 2;
    piece.volume += (ax * cx + ay * cy + az * cz) / 6;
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
