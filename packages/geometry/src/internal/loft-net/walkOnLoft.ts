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
  const periodic: boolean = solid.period !== 0;
  const rawRows: number = (solid.charts.length / 2 - (periodic ? 0 : 2)) / wide + (periodic ? 0 : 1);
  const hasSeam: boolean = rows !== rawRows || across !== wide;
  // Probe starting cell's two triangles directly.
  {
    const base: number = 2 * cell;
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
      if (d < best) {
        best = d;
        nearest = face;
        s = walkShared[1]!;
        t = walkShared[2]!;
      }
    }
  }
  for (let from: number = -1; from !== cell;) {
    // Inside a triangle no neighbour of a smooth sheet is closer; cells bordering a turn or corner seam may bend concavely.
    if (nearest >= 0 && s > 0 && t > 0 && s + t < 1) {
      if (!hasSeam) break;
      const seamRow: number = Math.floor(cell / across);
      const seamCol: number = cell - seamRow * across;
      const rawRow: number = strips[seamRow]!;
      const col: number = columns[seamCol]!;
      const prevCol: number = columns[(seamCol + across - 1) % across]!;
      const nextCol: number = columns[(seamCol + 1) % across]!;
      const onSeam: boolean =
        (seamRow > 0 && strips[seamRow - 1]! + 1 !== rawRow) ||
        (seamRow + 1 < rows && strips[seamRow + 1]! !== rawRow + 1) ||
        (periodic && (seamRow === 0 || seamRow === rows - 1) && strips[rows - 1]! + 1 !== strips[0]! + rawRows) ||
        (prevCol + 1) % wide !== col ||
        (col + 1) % wide !== nextCol;
      if (!onSeam) break;
    }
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
        if (at === from) continue;
        const base: number = 2 * at;
        let closer: boolean = false;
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
          if (d < best) {
            best = d;
            nearest = face;
            s = walkShared[1]!;
            t = walkShared[2]!;
            closer = true;
          }
        }
        if (closer) cell = at;
      }
    }
  }
  const { triangles } = solid;
  const w0: number = 1 - s - t;
  const shares: readonly [number, number, number] = [w0, s, t];
  const triBase: number = 3 * nearest;
  const v0: number = triangles[triBase]!;
  const v1: number = triangles[triBase + 1]!;
  const v2: number = triangles[triBase + 2]!;
  const place: ILoftPlace = standOnLoft(
    chart,
    cell,
    [v0, v1, v2],
    shares,
  );
  const { at, normal, rise } = place;
  const wayX: number = x - at[0] + rise * normal[0];
  const wayY: number = y - at[1] + rise * normal[1];
  const wayZ: number = z - at[2] + rise * normal[2];
  const outside: boolean = readLoftSide(solid, {
    coeffs,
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
    way: [wayX, wayY, wayZ],
  });
  place.distance = (outside ? 1 : -1) * Math.sqrt(best) - rise;
  return place;
}
