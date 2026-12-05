import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";
import type { IHumanArmTrajectoryKnotWeight } from "./IHumanArmTrajectoryKnotWeight";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import { prepareInner as humanArmTrajectoryModelPrepareInner } from "../human-arm-trajectory-model/prepareInner";

/**
 * A grid subproblem carried onto the knots' steps.
 * Parameter c: The knots' context; the grid's has the same arms and coordinates.
 * Parameter w: The interpolant's weights at each grid instant
 * (`prepareWeights`).
 * Returns: The reader, at the subproblem in the grid's steps, of the same
 * subproblem in the knots' steps: each moving knot's position, velocity and
 * acceleration steps, `3 width` of them a knot.
 */
export function prepareReduceHumanArmKnots(
  c: Pick<IHumanArmTrajectoryModelContext, "width" | "n" | "open">,
  w: readonly (readonly IHumanArmTrajectoryKnotWeight[])[],
): (
  model: IAutoMovieMotionHumanQuadraticProgram.IProblem,
) => IAutoMovieMotionHumanQuadraticProgram.IProblem {
  const width: number = c.width;
  const stride: number = 3 * width;
  const vars: number = (c.open ? c.n - 1 : c.n - 2) * stride;
  const inner: ReturnType<typeof humanArmTrajectoryModelPrepareInner> =
    humanArmTrajectoryModelPrepareInner(c);

  // Each grid instant's moving knot values, as each one's first variable
  // within the knots' steps and its weight; a fixed knot's never move.
  const spread: [number, number][][] = w.map(
    (row: readonly IHumanArmTrajectoryKnotWeight[]): [number, number][] =>
      row
        .filter((v: IHumanArmTrajectoryKnotWeight): boolean => inner(v.knot))
        .map((v: IHumanArmTrajectoryKnotWeight): [number, number] => [
          (v.knot - 1) * stride + v.block * width,
          v.weight,
        ]),
  );
  return (
    model: IAutoMovieMotionHumanQuadraticProgram.IProblem,
  ): IAutoMovieMotionHumanQuadraticProgram.IProblem => {
    // The widest coupling the curvature can write: two grid instants it
    // couples touch knots between the least and the greatest of theirs.
    let wide: number = 0;
    for (let r: number = 0; r < model.n; ++r) {
      const from: [number, number][] = spread[Math.floor(r / width) + 1]!;
      const row: Float64Array = model.p[r]!;
      for (
        let off: number = 0;
        off < row.length && r + off < model.n;
        ++off
      ) {
        if (row[off] === 0) continue;
        const to: [number, number][] =
          spread[Math.floor((r + off) / width) + 1]!;
        let least: number = Infinity;
        let most: number = -Infinity;
        for (const [j] of from) {
          least = Math.min(least, j);
          most = Math.max(most, j);
        }
        for (const [i] of to) {
          least = Math.min(least, i);
          most = Math.max(most, i);
        }
        if (most >= least) wide = Math.max(wide, most - least + width - 1);
      }
    }
    wide = Math.min(wide, Math.max(0, vars - 1));
    // The curvature's upper band, `upper[a][b - a]` for `b >= a`: each
    // product lands in the cell it lands in the symmetric square, in the same
    // order, and a cell below the diagonal, which the band never reads, is
    // not written.
    const upper: Float64Array[] = Array.from(
      { length: vars },
      (): Float64Array => new Float64Array(wide + 1),
    );
    const q: Float64Array = new Float64Array(vars);
    for (let r: number = 0; r < model.n; ++r) {
      const from: [number, number][] = spread[Math.floor(r / width) + 1]!;
      const slot: number = r % width;
      for (const [j, weight] of from)
        q[j + slot] = q[j + slot]! + weight * model.q[r]!;
      const row: Float64Array = model.p[r]!;
      for (
        let off: number = 0;
        off < row.length && r + off < model.n;
        ++off
      ) {
        const value: number = row[off]!;
        if (value === 0) continue;
        const to: [number, number][] =
          spread[Math.floor((r + off) / width) + 1]!;
        const other: number = (r + off) % width;
        for (const [j, wj] of from)
          for (const [i, wi] of to) {
            const a: number = j + slot;
            const b: number = i + other;
            if (b >= a)
              upper[a]![b - a] = upper[a]![b - a]! + value * wj * wi;
            if (off !== 0 && a >= b)
              upper[b]![a - b] = upper[b]![a - b]! + value * wj * wi;
          }
      }
    }
    const rows: IAutoMovieMotionHumanQuadraticProgram.IRow[] = [];
    for (const row of model.rows) {
      const sum: number[] = [];
      row.index.forEach((r: number, at: number): void => {
        const slot: number = r % width;
        for (const [j, weight] of spread[Math.floor(r / width) + 1]!) {
          const a: number = j + slot;
          sum[a] = (sum[a] ?? 0) + weight * row.coef[at]!;
        }
      });
      // Only the variables the row reads have a place in `sum`.
      const index: number[] = [];
      sum.forEach((_: number, a: number): void => {
        index.push(a);
      });
      if (index.length === 0) continue;
      rows.push({
        ...row,
        index,
        coef: index.map((a: number): number => sum[a]!),
      });
    }

    // The band holds the curvature's farthest entry and every row's span,
    // since the solver's reduced system couples a row's variables.
    let band: number = 0;
    for (let a: number = 0; a < vars; ++a)
      for (let off: number = wide; off > band; --off)
        if (upper[a]![off] !== 0) {
          band = off;
          break;
        }
    for (const row of rows)
      band = Math.max(band, row.index[row.index.length - 1]! - row.index[0]!);
    const p: Float64Array[] = Array.from(
      { length: vars },
      (_: unknown, a: number): Float64Array => {
        const row: Float64Array = new Float64Array(band + 1);
        for (let off: number = 0; off <= band && a + off < vars; ++off)
          row[off] = off <= wide ? upper[a]![off]! : 0;
        return row;
      },
    );
    return { n: vars, band, p, q, rows };
  };
}
