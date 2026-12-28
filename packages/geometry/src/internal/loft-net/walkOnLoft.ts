import { prepareLoftTriangleCoeffs } from "../loft-solid/prepareLoftTriangleCoeffs";
import { projectLoftTriangle } from "../loft-solid/projectLoftTriangle";
import type { ILoftChart } from "./ILoftChart";
import type { ILoftPlace } from "./ILoftPlace";
import { readLoftSide } from "./readLoftSide";
import { standOnLoft } from "./standOnLoft";

const walkShared: Float64Array = new Float64Array(3);

/**
 * Find the closest place of a loft from a cell near it, going on to the cells beside
 * while one of them is closer.
 *
 * The start has to lie on the sheet that is meant, as with the closest feature that a
 * pair of bodies keeps from one step to the next. No other sheet is looked for.
 *
 * @reference [V-Clip](https://doi.org/10.1145/285857.285860): closest features are walked to from the last ones
 */
export function walkOnLoft(
  chart: ILoftChart,
  start: number,
  x: number,
  y: number,
  z: number,
): ILoftPlace {
  const { solid, rows: strips, columns, wide, faces } = chart;
  const across: number = columns.length;
  const rows: number = strips.length;
  const coeffs: Float64Array = solid.triangleCoeffs ??
    prepareLoftTriangleCoeffs(solid.positions, solid.triangles);
  let best: number = Infinity;
  let nearest: number = -1;
  let s: number = 0;
  let t: number = 0;
  let cell: number = start;
  const look = (at: number): boolean => {
    let closer: boolean = false;
    const base: number = 2 * at;
    for (let half: number = 0; half < 2; ++half) {
      const face: number = faces[base + half]!;
      if (face < 0) continue;
      const d: number = projectLoftTriangle(
        solid,
        coeffs,
        face,
        x,
        y,
        z,
        Infinity,
        best,
        walkShared,
      );
      if (!(d < best)) continue;
      best = d;
      nearest = face;
      s = walkShared[1]!;
      t = walkShared[2]!;
      closer = true;
    }
    return closer;
  };
  const periodic: boolean = solid.period !== 0;
  const rawRows: number = (solid.charts.length / 2 - (periodic ? 0 : 2)) / wide + (periodic ? 0 : 1);
  const hasSeam: boolean = rows !== rawRows || across !== wide;
  const atSeam = (atCell: number): boolean => {
    const row: number = Math.floor(atCell / across);
    const column: number = atCell - row * across;
    const rawRow: number = strips[row]!;
    if (row > 0 && strips[row - 1]! + 1 !== rawRow) return true;
    if (row + 1 < rows) {
      const nextRow: number = strips[row + 1]!;
      if (nextRow !== rawRow + 1) return true;
    }
    if (periodic && (row === 0 || row === rows - 1) && strips[rows - 1]! + 1 !== strips[0]! + rawRows) return true;
    const col: number = columns[column]!;
    const prevCol: number = columns[(column + across - 1) % across]!;
    const nextCol: number = columns[(column + 1) % across]!;
    return (prevCol + 1) % wide !== col || (col + 1) % wide !== nextCol;
  };
  look(cell);
  for (let from: number = -1; from !== cell;) {
    // Inside a triangle no neighbour of a smooth sheet is closer; cells bordering a turn or corner seam may bend concavely.
    if (nearest >= 0 && s > 0 && t > 0 && s + t < 1 && (!hasSeam || !atSeam(cell))) break;
    from = cell;
    const row: number = Math.floor(from / across);
    const column: number = from - row * across;
    for (let r: number = row - 1; r <= row + 1; ++r) {
      if (!periodic && (r < 0 || r >= rows)) continue;
      // All cells round a tip lie beside each other, so the way over it is open.
      const isRound: boolean = !periodic &&
        r === row &&
        (r === 0 || r === rows - 1);
      const first: number = isRound ? 0 : column - 1;
      const last: number = isRound ? across - 1 : column + 1;
      const rowBase: number = ((r + rows) % rows) * across;
      for (let c: number = first; c <= last; ++c) {
        const at: number = rowBase + (c + across) % across;
        if (at !== from && look(at)) cell = at;
      }
    }
  }
  const { triangles } = solid;
  const shares: readonly [number, number, number] = [1 - s - t, s, t];
  const place: ILoftPlace = standOnLoft(
    chart,
    cell,
    [
      triangles[3 * nearest]!,
      triangles[3 * nearest + 1]!,
      triangles[3 * nearest + 2]!,
    ],
    shares,
  );
  const { at, normal, rise } = place;
  const outside: boolean = readLoftSide(solid, {
    nearest,
    shares,
    beside: () => {
      const list: number[] = [];
      const row: number = Math.floor(cell / across);
      const column: number = cell - row * across;
      for (let r: number = row - 1; r <= row + 1; ++r) {
        if (!periodic && (r < 0 || r >= rows)) continue;
        const isRound: boolean = !periodic &&
          r === row &&
          (r === 0 || r === rows - 1);
        const first: number = isRound ? 0 : column - 1;
        const last: number = isRound ? across - 1 : column + 1;
        const rowBase: number = ((r + rows) % rows) * across;
        for (let c: number = first; c <= last; ++c) {
          const other: number = rowBase + (c + across) % across;
          list.push(faces[2 * other]!, faces[2 * other + 1]!);
        }
      }
      return list;
    },
    way: [
      x - at[0] + rise * normal[0],
      y - at[1] + rise * normal[1],
      z - at[2] + rise * normal[2],
    ],
  });
  return { ...place, distance: (outside ? 1 : -1) * Math.sqrt(best) - rise };
}
