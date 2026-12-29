import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySparseQuadratic as Quadratic,
} from "@automovie/geometry";

import type { ILevelPoint } from "./ILevelPoint";
import type { ILevelSide } from "./ILevelSide";
import type { ILoadAsk } from "./ILoadAsk";
import type { ILoadNode } from "./ILoadNode";
import type { IMassCscPlan } from "./IMassCscPlan";
import { prepareMassCsc } from "./prepareMassCsc";

/**
 * Prepare a request-scoped load shifter that reuses prepared sparse quadratic solvers across
 * calls with matching constraint CSC patterns while keeping every call's full variables, rows,
 * bounds, and cold-start state identical to a fresh solve.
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
  const prepared: Map<string, Quadratic.IPrepared> = new Map();
  return function shift(
    nodes: readonly ILoadNode[],
    asks: readonly ILoadAsk[],
    close: number,
  ): readonly ILevelPoint[] | null {
    const bounds: readonly (readonly IBound[])[] = nodes.map(({ sides }) =>
      boundBetween(sides, close),
    );
    /** Way of each node that an ask of 1 pulls it, where its support is a line or a point. */
    const pulls: readonly (readonly ILevelPoint[])[] = asks.map(
      ({ x, z, gains }) =>
        nodes.map(({ share }, node) => {
          const gain: number = gains[node]! / share;
          return gain === 0
            ? NONE
            : bounds[node]!.filter(({ isShut }) => isShut).reduce(leaveOut, {
                x: gain * x,
                z: gain * z,
              });
        }),
    );
    const forces: number[] | null = AutoMovieGeometryMath.solveLinearSystem(
      asks.map(({ x, z, gains, weight }, row) =>
        pulls.map((pulled, column) =>
          pulled.reduce(
            (sum, way, node) => sum + gains[node]! * (x * way.x + z * way.z),
            row === column ? 1 / weight : 0,
          ),
        ),
      ),
      asks.map(({ miss }) => miss),
    );
    const moved = forces && nodes.map((_, node): ILevelPoint => ({
      x: pulls.reduce((sum, pulled, row) => sum + forces[row]! * pulled[node]!.x, 0),
      z: pulls.reduce((sum, pulled, row) => sum + forces[row]! * pulled[node]!.z, 0),
    }));
    const weakest = asks.reduce(
      (last, ask) => Math.max(last, ask.rank),
      -Infinity,
    );
    if (moved && asks.every(({ rank, miss, gains, x, z, spare }) =>
      rank === weakest || Math.abs(gains.reduce((sum, gain, node) =>
        sum + gain * (x * moved[node]!.x + z * moved[node]!.z), -miss)) <= spare,
    ) && bounds.every((own, node) => own.every((
      { x, z, least, most, isShut },
    ) => {
      const way: number = x * moved[node]!.x + z * moved[node]!.z;
      return isShut || (way >= least - close && way <= most + close);
    }))) return moved;

    const nearest: INearest | null = comeNearest();
    if (!nearest) return null;
    // The last hair of a place at a border would hold the load there for as long as anything still gets nearer.
    const ways: readonly number[] = solve(asks.map((ask, row) => around(ask, nearest.given[row]!)), () => false) ??
      nearest.ways;
    return nodes.map((_, node) => ({
      x: ways[2 * node]!,
      z: ways[2 * node + 1]!,
    }));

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
      return gains.reduce(
        (sum, gain, node) => sum + gain * (x * ways[2 * node]! + z * ways[2 * node + 1]!),
        0,
      );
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
      const width: number = 2 * nodes.length;
      const costs: readonly number[] = [
        ...nodes.flatMap(({ share }) => [share, share]),
        ...asks.map(({ weight }) => weight),
      ];
      const columns: number = costs.length;
      const [rows, places, values]: readonly [number[], number[], number[]] = [
        [],
        [],
        [],
      ];
      const [lower, upper]: readonly [number[], number[]] = [[], []];
      const put = (column: number, value: number): void => {
        if (value === 0) return;
        rows.push(lower.length);
        places.push(column);
        values.push(value);
      };
      for (const [node, own] of bounds.entries())
        for (const { x, z, least, most, isShut } of own) {
          put(2 * node, x);
          put(2 * node + 1, z);
          lower.push(isShut ? 0 : least);
          upper.push(isShut ? 0 : most);
        }
      for (const [row, ask] of asks.entries()) {
        const amount: readonly [number, number] | null = amounts[row]!;
        if (!amount) continue;
        const { gains, x, z }: ILoadAsk = ask;
        for (const [node, gain] of gains.entries()) {
          put(2 * node, gain * x);
          put(2 * node + 1, gain * z);
        }
        if (misses(ask)) put(width + row, 1);
        lower.push(amount[0]);
        upper.push(amount[1]);
      }
      const { matrix }: IMassCscPlan = prepareMassCsc(
        lower.length,
        columns,
        Int32Array.from(rows),
        Int32Array.from(places),
        Float64Array.from(values),
        rows.length,
      );
      const hessian: Quadratic.IMatrix = {
        rows: columns,
        columns,
        start: Array.from({ length: columns + 1 }, (_, column) => column),
        index: Array.from({ length: columns }, (_, column) => column),
        value: costs,
      };
      const patternKey: string = `${matrix.rows}/${matrix.columns}/${matrix.start.join(",")}/${matrix.index.join(",")}`;
      let solver: Quadratic.IPrepared | undefined = prepared.get(patternKey);
      if (solver === undefined) {
        solver = Quadratic.prepare({ hessian, constraints: matrix });
        prepared.set(patternKey, solver);
      }
      const found: Quadratic.IResult = solver.solve({
        hessian,
        constraints: matrix,
        lower,
        upper,
        linear: new Array<number>(columns).fill(0),
      });
      return found.success ? found.value.x : null;
    }
  };
}

/** Sine of the angle by which two directions still count as one. */
const SAME: number = 1e-9;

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

/**
 * The bounds between sides, with those that face each other in one.
 *
 * A node that no place bears stands at the mean of what its supports ask for, and may stay there.
 */
function boundBetween(
  sides: readonly ILevelSide[],
  close: number,
): readonly IBound[] {
  const found: { readonly x: number; readonly z: number; least: number; most: number }[] = [];
  for (const { x, z, most } of sides) {
    const room: number = Math.max(0, most);
    const known = found.find((one) => Math.abs(one.x * z - one.z * x) <= SAME);
    if (!known) found.push({ x, z, least: -Infinity, most: room });
    else if (known.x * x + known.z * z > 0)
      known.most = Math.min(known.most, room);
    else known.least = Math.max(known.least, -room);
  }
  return found.map((one) => ({
    ...one,
    isShut: one.most - one.least <= close,
  }));
}
