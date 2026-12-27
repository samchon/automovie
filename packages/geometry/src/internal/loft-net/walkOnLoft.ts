import { prepareLoftTriangleCoeffs } from "../loft-solid/prepareLoftTriangleCoeffs";
import { projectLoftTriangle } from "../loft-solid/projectLoftTriangle";
import type { ILoftChart } from "./ILoftChart";
import type { ILoftPlace } from "./ILoftPlace";
import { readLoftSide } from "./readLoftSide";
import { standOnLoft } from "./standOnLoft";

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
  const { solid, columns, faces } = chart;
  const across: number = columns.length;
  const rows: number = faces.length / 2 / across;
  const coeffs: Float64Array = solid.triangleCoeffs ??
    prepareLoftTriangleCoeffs(solid.positions, solid.triangles);
  const shared: Float64Array = new Float64Array(3);
  let best: number = Infinity;
  let nearest: number = -1;
  let s: number = 0;
  let t: number = 0;
  let cell: number = start;
  const look = (at: number): boolean => {
    let closer: boolean = false;
    for (let half: number = 0; half < 2; ++half) {
      const face: number = faces[2 * at + half]!;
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
        shared,
      );
      if (!(d < best)) continue;
      [best, nearest, s, t] = [d, face, shared[1]!, shared[2]!];
      closer = true;
    }
    return closer;
  };
  /** Cells that touch one, itself among them. */
  const around = (from: number): number[] => {
    const cells: number[] = [];
    const row: number = Math.floor(from / across);
    const column: number = from - row * across;
    for (let r: number = row - 1; r <= row + 1; ++r) {
      if (!solid.period && (r < 0 || r >= rows)) continue;
      // All cells round a tip lie beside each other, so the way over it is open.
      const isRound: boolean = !solid.period &&
        r === row &&
        (r === 0 ||
        r === rows - 1);
      const [first, last]: [number, number] = isRound
        ? [0, across - 1]
        : [column - 1, column + 1];
      for (let c: number = first; c <= last; ++c)
        cells.push(((r + rows) % rows) * across + (c + across) % across);
    }
    return cells;
  };
  look(cell);
  for (let from: number = -1; from !== cell;) {
    // Inside a triangle no neighbour of a smooth sheet is closer.
    if (nearest >= 0 && s > 0 && t > 0 && s + t < 1) break;
    from = cell;
    for (const at of around(from)) if (at !== from && look(at)) cell = at;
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
    beside: () =>
      around(cell).flatMap((other) => [
        faces[2 * other]!,
        faces[2 * other + 1]!,
      ]),
    way: [
      x - at[0] + rise * normal[0],
      y - at[1] + rise * normal[1],
      z - at[2] + rise * normal[2],
    ],
  });
  return { ...place, distance: (outside ? 1 : -1) * Math.sqrt(best) - rise };
}
