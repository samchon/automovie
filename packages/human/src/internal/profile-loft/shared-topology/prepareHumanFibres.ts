import { AutoMovieGeometryMath } from "@automovie/geometry";

type Cell = readonly [number, number, number, number];

interface IFibres {
  readonly nx: Float64Array;
  readonly ny: Float64Array;
  readonly nz: Float64Array;
  readonly reach: Float64Array;
  readonly orientation: number;
}

/**
 * Take directions from the unsplit drawing, before choosing mesh diagonals.
 *
 * Each bilinear corner contributes the cross product of its two incident
 * generators. For the volume integral, a bilinear cell contributes the
 * average of its two triangulations. Use the same origin for every cell.
 * The furthest corner bounds the full cell, including the opposite corner
 * whether or not a later triangle actually joins it to this vertex.
 */
export function prepareHumanFibres(
  count: number,
  guide: Uint32Array,
  cells: ReadonlyMap<number, Cell>,
  x: Float64Array,
  y: Float64Array,
  z: Float64Array,
): IFibres {
  const nx: Float64Array = new Float64Array(count);
  const ny: Float64Array = new Float64Array(count);
  const nz: Float64Array = new Float64Array(count);
  const reach: Float64Array = new Float64Array(count);
  const ox: number = x[0]!, oy: number = y[0]!, oz: number = z[0]!;
  let volume: number = 0;
  function edge(a: number, b: number): void {
    const dx: number = x[b]! - x[a]!, dy: number = y[b]! - y[a]!, dz: number = z[b]! - z[a]!;
    const squared: number = dx * dx + dy * dy + dz * dz;
    if (squared > reach[a]!) reach[a] = squared;
    if (squared > reach[b]!) reach[b] = squared;
  }
  function corner(a: number, b: number, c: number): number {
    const u: number = x[b]! - x[a]!, v: number = y[b]! - y[a]!, w: number = z[b]! - z[a]!;
    const p: number = x[c]! - x[a]!, q: number = y[c]! - y[a]!, r: number = z[c]! - z[a]!;
    const dx: number = v * r - w * q, dy: number = w * p - u * r, dz: number = u * q - v * p;
    nx[a]! += dx;
    ny[a]! += dy;
    nz[a]! += dz;
    edge(a, b);
    return dx * (x[a]! - ox) + dy * (y[a]! - oy) + dz * (z[a]! - oz);
  }
  for (let i: number = 0; i < guide.length; i += 3) {
    const cell: Cell | undefined = cells.get(i / 3);
    if (cell) {
      const [a, b, c, d] = cell;
      volume += (corner(a, b, d) + corner(b, c, a) + corner(c, d, b) + corner(d, a, c)) / 2;
      edge(a, c);
      edge(b, d);
      i += 3;
    } else {
      const a: number = guide[i]!, b: number = guide[i + 1]!, c: number = guide[i + 2]!;
      volume += corner(a, b, c);
      corner(b, c, a);
      corner(c, a, b);
    }
  }
  const orientation: number = volume < 0 ? -1 : 1;
  for (let i: number = 0; i < count; ++i) {
    const length: number = AutoMovieGeometryMath.hypot(nx[i]!, ny[i]!, nz[i]!);
    if (length === 0) continue;
    nx[i]! *= orientation / length;
    ny[i]! *= orientation / length;
    nz[i]! *= orientation / length;
  }
  return { nx, ny, nz, orientation, reach };
}
