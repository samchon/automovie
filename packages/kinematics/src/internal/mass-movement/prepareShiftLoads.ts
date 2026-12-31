import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySparseQuadratic,
} from "@automovie/geometry";

import type { ILevelPoint } from "./ILevelPoint";
import type { ILevelSide } from "./ILevelSide";
import type { ILoadAsk } from "./ILoadAsk";
import type { ILoadNode } from "./ILoadNode";

/**
 * Prepare a request-scoped load shifter that reuses prepared sparse quadratic solvers across
 * calls with matching constraint CSC patterns. A node with no gain and a feasible origin has
 * an independent minimum of zero. It needs no columns, bounds or slack variables.
 *
 * @reference Kajita, S. et al. (2003). Biped Walking Pattern Generation by Using Preview Control of
 *   Zero-Moment Point. IEEE ICRA, 1620-1626.
 * @reference Wieber, P.-B. (2006). Trajectory Free Linear Model Predictive Control for Stable Walking
 *   in the Presence of Strong Perturbations. IEEE-RAS Humanoids, 137-142.
 * @returns A load shifter whose prepared solvers live only for the caller's request.
 */
export function prepareShiftLoads(): (
  nodes: readonly ILoadNode[],
  asks: readonly ILoadAsk[],
  close: number,
) => readonly ILevelPoint[] | null {
  const prepared: Map<string, AutoMovieGeometrySparseQuadratic.IPrepared> = new Map();
  return function shift(
    nodes: readonly ILoadNode[],
    asks: readonly ILoadAsk[],
    close: number,
  ): readonly ILevelPoint[] | null {
    // Prepare the incidence lists once, in wish order and then node order.
    // The same lists assemble the small direct system and the constrained fit.
    const byNode: { row: number; gain: number }[][] = Array.from({ length: nodes.length }, () => []);
    for (const [row, ask] of asks.entries())
      for (const [node, gain] of ask.gains.entries())
        if (gain !== 0) byNode[node]!.push({ row, gain });
    const active = nodes.flatMap((one, node) => byNode[node]!.length || one.required ? [node] : []);
    const offsets = new Int32Array(nodes.length);
    active.forEach((node, i) => { offsets[node] = 2 * i; });
    const bounds = active.map((node) => boundBetween(nodes[node]!.sides));
    if (bounds.some((sides) => sides.some(({ least, most }) => least > most))) return null;
    const constrained = asks.some(({ within }) => within !== undefined);
    const weakest = asks.reduce((last, ask) => Math.max(last, ask.rank), -Infinity);
    const moved = constrained ? null : direct();
    if (moved && asks.every((ask) =>
      ask.rank === weakest || Math.abs(amountOf(ask, moved) - ask.miss) <= ask.spare,
    ) && supported(moved)) return expand(moved);

    function supported(ways: readonly number[]): boolean {
      return bounds.every((own, node) => own.every(({ x, z, least, most }) => {
        const way = x * ways[2 * node]! + z * ways[2 * node + 1]!;
        return way >= least - close && way <= most + close;
      }));
    }

    function expand(ways: readonly number[]): readonly ILevelPoint[] {
      const points = new Array<ILevelPoint>(nodes.length).fill(NONE);
      active.forEach((node, i) => {
        points[node] = { x: ways[2 * i]!, z: ways[2 * i + 1]! };
      });
      return points;
    }

    // A pressure node couples only wishes that see it. Form each contribution
    // once, then solve the connected blocks separately in original row order.
    function direct(): number[] | null {
      const matrix = asks.map(({ weight }, row) => new Map([[row, 1 / weight]]));
      const pulls = active.map((node, i) => {
        const lines = bounds[i]!.filter(({ isShut }) => isShut);
        if (lines.length > 1) return [];
        const list = byNode[node]!;
        const ways = list.map(({ row, gain }) => {
          const { x, z } = asks[row]!;
          const scale = gain / nodes[node]!.share;
          const pull = { x: scale * x, z: scale * z };
          return { row, way: lines.length ? leaveOut(pull, lines[0]!) : pull };
        });
        for (const { row, gain } of list) {
          const { x, z } = asks[row]!;
          const entries = matrix[row]!;
          for (const { row: column, way } of ways) {
            const value = gain * (x * way.x + z * way.z);
            if (value === 0) continue;
            entries.set(column, (entries.get(column) ?? 0) + value);
            if (!matrix[column]!.has(row)) matrix[column]!.set(row, 0);
          }
        }
        return ways;
      });
      const seen = new Set<number>();
      const forces: number[] = [];
      for (let row = 0; row < asks.length; ++row) {
        if (seen.has(row)) continue;
        const block = new Set([row]);
        for (const index of block) {
          seen.add(index);
          for (const column of matrix[index]!.keys()) block.add(column);
        }
        const rows = [...block].sort((a, b) => a - b);
        const solved = AutoMovieGeometryMath.solveLinearSystem(
          rows.map((i) => rows.map((j) => matrix[i]!.get(j) ?? 0)),
          rows.map((i) => asks[i]!.miss),
        );
        if (!solved) return null;
        rows.forEach((i, index) => { forces[i] = solved[index]!; });
      }
      return pulls.flatMap((list) => [
        list.reduce((sum, { row, way }) => sum + forces[row]! * way.x, 0),
        list.reduce((sum, { row, way }) => sum + forces[row]! * way.z, 0),
      ]);
    }

    const least: number[] = [];
    const most: number[] = [];
    for (const sides of bounds)
      for (const side of sides) {
        least.push(side.least);
        most.push(side.most);
      }
    // The earlier fit is still available if these intervals have no common solution.
    // The incoming velocity stays fixed. Incidental pose targets may yield.
    if (constrained) {
      const fit = solve(
        asks.map((ask) => ask.within ?? (ask.rank === 0 ? around(ask, ask.miss) : [ask.miss, ask.miss])),
        (ask) => ask.rank !== 0 && !ask.within,
      );
      return fit && expand(fit);
    }
    const nearest: INearest | null = comeNearest();
    if (!nearest) return null;
    // The last hair of a place at a border would hold the load there for as long as anything still gets nearer.
    const ways: readonly number[] = solve(asks.map((ask, row) => around(ask, nearest.given[row]!)), () => false) ??
      nearest.ways;
    return expand(ways);

    /**
     * Bring the mass as near as the supports bear to what is asked in the first place, and then to the rest in turn.
     *
     * Priced against each other, a place that the supports cannot give would bend what they can, and what
     * leads the mass back from there would press beside them.
     */
    function comeNearest(): INearest | null {
      const ranks: readonly number[] = [...new Set(asks.map(({ rank }) => rank))].sort(
        (a, b) => a - b,
      );
      const last: number = ranks[ranks.length - 1]!;
      // Most often the supports give all but the last.
      const whole: readonly number[] | null = ranks.length > 1
        ? solve(
            asks.map((ask) =>
              ask.rank < last ? around(ask, ask.miss) : [ask.miss, ask.miss],
            ),
            ({ rank }) => rank === last,
          )
        : null;
      if (whole)
        return { ways: whole, given: asks.map((ask) => ask.rank < last ? ask.miss : amountOf(ask, whole)) };
      let found: INearest | null = null;
      for (const own of ranks) {
        const before: readonly number[] = found?.given ?? [];
        const ways: readonly number[] | null = solve(
          asks.map((ask, row) =>
            ask.rank < own
              ? around(ask, before[row]!)
              : ask.rank === own
                ? [ask.miss, ask.miss]
                : null,
          ),
          ({ rank }) => rank === own,
        );
        if (!ways) return found;
        // What was given in an earlier place stays its measure, so nothing spares twice.
        found =
          { ways, given: asks.map((ask, row) => ask.rank < own ? before[row]! : amountOf(ask, ways)) };
      }
      return found;
    }

    /** What some ways of the nodes give of an ask. */
    function amountOf(
      { x, z, gains }: ILoadAsk,
      ways: readonly number[],
    ): number {
      let sum = 0;
      for (const [node, gain] of gains.entries()) {
        if (gain === 0) continue;
        const offset = offsets[node]!;
        sum += gain * (x * ways[offset]! + z * ways[offset + 1]!);
      }
      return sum;
    }

    /** An amount with what its ask can spare. */
    function around(
      { spare }: ILoadAsk,
      amount: number,
    ): readonly [number, number] {
      return [amount - spare, amount + spare];
    }

    /**
     * Find the least ways of all nodes along x and z that give each ask an amount between two.
     *
     * @param amounts The bounds of each ask, `null` for one that is left out.
     * @param misses Whether an ask may be missed, for its weight.
     */
    function solve(
      amounts: readonly (readonly [least: number, most: number] | null)[],
      misses: (ask: ILoadAsk) => boolean,
    ): readonly number[] | null {
      const lower = least.slice();
      const upper = most.slice();
      const rows: number[] = [];
      const slack: number[] = [];
      const costs = active.flatMap((node) => [nodes[node]!.share, nodes[node]!.share]);
      for (let r = 0; r < amounts.length; ++r) {
        const amount = amounts[r];
        if (!amount) continue;
        if (misses(asks[r]!)) {
          slack.push(lower.length);
          costs.push(asks[r]!.weight);
        }
        rows[r] = lower.length;
        lower.push(amount[0]);
        upper.push(amount[1]);
      }
      const columns = costs.length;
      if (columns === 0)
        return lower.every((lo, row) => lo <= 0 && upper[row]! >= 0) ? [] : null;
      const hessian: AutoMovieGeometrySparseQuadratic.IMatrix = {
        rows: columns,
        columns,
        start: Array.from({ length: columns + 1 }, (_, column) => column),
        index: Array.from({ length: columns }, (_, column) => column),
        value: costs,
      };
      const linear = new Array<number>(columns).fill(0);
      const start: number[] = [0];
      const index: number[] = [];
      const value: number[] = [];
      const put = (row: number, entry: number): void => {
        if (entry === 0) return;
        index.push(row);
        value.push(entry);
      };
      let offset = 0;
      for (let node = 0; node < active.length; ++node) {
        const sides = bounds[node]!;
        for (const axis of AXES) {
          for (let i = 0; i < sides.length; ++i)
            put(offset + i, sides[i]![axis]);
          for (const { row, gain } of byNode[active[node]!]!)
            if (rows[row] !== undefined) put(rows[row]!, gain * asks[row]![axis]);
          start.push(index.length);
        }
        offset += sides.length;
      }
      for (const row of slack) {
        put(row, 1);
        start.push(index.length);
      }
      const matrix: AutoMovieGeometrySparseQuadratic.IMatrix = { rows: lower.length, columns, start, index, value };
      const patternKey: string = `${matrix.rows}/${matrix.columns}/${matrix.start.join(",")}/${matrix.index.join(",")}`;
      let solver: AutoMovieGeometrySparseQuadratic.IPrepared | undefined = prepared.get(patternKey);
      if (solver === undefined) {
        solver = AutoMovieGeometrySparseQuadratic.prepare({ hessian, constraints: matrix });
        prepared.set(patternKey, solver);
      }
      const found: AutoMovieGeometrySparseQuadratic.IResult = solver.solve({
        hessian,
        constraints: matrix,
        lower,
        upper,
        linear,
      });
      if (!found.success || !supported(found.value.x)) return null;
      const ways = found.value.x;
      for (const [row, range] of amounts.entries()) {
        if (!range || misses(asks[row]!)) continue;
        const got = amountOf(asks[row]!, ways);
        if (got < range[0] - close || got > range[1] + close) return null;
      }
      return ways;
    }
  };
}

const AXES = ["x", "z"] as const;
const NONE: ILevelPoint = { x: 0, z: 0 };

/** What comes as near as the supports bear. */
interface INearest {
  /** The ways of all nodes along x and z. */
  readonly ways: readonly number[];

  /** The amount of each ask that the supports give, before anything is spared of it. */
  readonly given: readonly number[];
}

/** The least and the greatest way of a node along one direction. */
interface IBound {
  readonly x: number;
  readonly z: number;
  readonly least: number;
  readonly most: number;

  /** Whether they leave no room, as across a support that is a line. */
  readonly isShut: boolean;
}

/** What is left of a way without its part along a direction. */
function leaveOut(way: ILevelPoint, { x, z }: IBound): ILevelPoint {
  const part: number = way.x * x + way.z * z;
  return { x: way.x - part * x, z: way.z - part * z };
}

/** Combine only matching unit normals. Even a small tilt can cut a narrow support. */
function boundBetween(sides: readonly ILevelSide[]): readonly IBound[] {
  const found: { readonly x: number; readonly z: number; least: number; most: number }[] = [];
  for (const { x, z, most } of sides) {
    const known = found.find((one) =>
      (one.x === x && one.z === z) || (one.x === -x && one.z === -z),
    );
    if (!known) found.push({ x, z, least: -Infinity, most });
    else if (known.x === x && known.z === z)
      known.most = Math.min(known.most, most);
    else known.least = Math.max(known.least, -most);
  }
  return found.map((one) => ({
    ...one,
    isShut: one.most === 0 && one.least === 0,
  }));
}
