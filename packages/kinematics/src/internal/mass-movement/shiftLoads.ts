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

/** Sine of the angle by which two directions still count as one. */
const SAME: number = 1e-9;

/**
 * Move the nodes of a load as little as gives the mass over them what is asked.
 *
 * What is asked depends evenly on the nodes, so the nearest nodes solve one small linear system. A
 * node on a support that is a line moves along it alone, and one on a point stays.
 * Where supports do not bear them, a convex program finds the nearest ones that they bear, and what
 * these cannot give is missed.
 *
 * @reference Kajita, S. et al. (2003). Biped Walking Pattern Generation by Using Preview Control of
 *   Zero-Moment Point. IEEE ICRA, 1620-1626.
 * @reference Wieber, P.-B. (2006). Trajectory Free Linear Model Predictive Control for Stable Walking
 *   in the Presence of Strong Perturbations. IEEE-RAS Humanoids, 137-142.
 * @returns How far each node moves, or `null` where the program finds none.
 */
export function shiftLoads(
  nodes: readonly ILoadNode[],
  asks: readonly ILoadAsk[],
  close: number,
): readonly ILevelPoint[] | null {
  const bounds: readonly (readonly IBound[])[] = nodes.map(({ sides }) => boundBetween(sides, close));
  /** Way of each node that an ask of 1 pulls it, where its support is a line or a point. */
  const pulls: readonly (readonly ILevelPoint[])[] = asks.map(({ x, z, gains }) => nodes.map(({ share }, node) => {
    const gain: number = gains[node]! / share;
    return gain === 0 ? NONE : bounds[node]!.filter(({ isShut }) => isShut).reduce(leaveOut, { x: gain * x, z: gain * z });
  }));
  const forces: number[] | null = AutoMovieGeometryMath.solveLinearSystem(
    asks.map(({ x, z, gains, weight }, row) => pulls.map((pulled, column) =>
      pulled.reduce((sum, way, node) => sum + gains[node]! * (x * way.x + z * way.z), row === column ? 1 / weight : 0),
    )),
    asks.map(({ miss }) => miss),
  );
  const moved = forces && nodes.map((_, node): ILevelPoint => ({
    x: pulls.reduce((sum, pulled, row) => sum + forces[row]! * pulled[node]!.x, 0),
    z: pulls.reduce((sum, pulled, row) => sum + forces[row]! * pulled[node]!.z, 0),
  }));
  if (moved && bounds.every((own, node) => own.every(({ x, z, least, most, isShut }) => {
    const way: number = x * moved[node]!.x + z * moved[node]!.z;
    return isShut || (way >= least - close && way <= most + close);
  }))) return moved;

  // The ways of all nodes along x and z, and then what each ask is missed by.
  const width: number = 2 * nodes.length;
  const columns: number = width + asks.length;
  const [rows, places, values]: readonly [number[], number[], number[]] = [[], [], []];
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
  for (const [row, { gains, x, z, miss }] of asks.entries()) {
    for (const [node, gain] of gains.entries()) {
      put(2 * node, gain * x);
      put(2 * node + 1, gain * z);
    }
    put(width + row, 1);
    lower.push(miss);
    upper.push(miss);
  }
  const { matrix }: IMassCscPlan = prepareMassCsc(
    lower.length, columns, Int32Array.from(rows), Int32Array.from(places), Float64Array.from(values), rows.length,
  );
  const hessian: Quadratic.IMatrix = {
    rows: columns,
    columns,
    start: Array.from({ length: columns + 1 }, (_, column) => column),
    index: Array.from({ length: columns }, (_, column) => column),
    value: [...nodes.flatMap(({ share }) => [share, share]), ...asks.map(({ weight }) => weight)],
  };
  const found: Quadratic.IResult = Quadratic.prepare({ hessian, constraints: matrix }).solve({
    hessian, constraints: matrix, lower, upper, linear: new Array<number>(columns).fill(0),
  });
  return found.success
    ? nodes.map((_, node) => ({ x: found.value.x[2 * node]!, z: found.value.x[2 * node + 1]! }))
    : null;
}

const NONE: ILevelPoint = { x: 0, z: 0 };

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
function boundBetween(sides: readonly ILevelSide[], close: number): readonly IBound[] {
  const found: { readonly x: number; readonly z: number; least: number; most: number }[] = [];
  for (const { x, z, most } of sides) {
    const room: number = Math.max(0, most);
    const known = found.find((one) => Math.abs(one.x * z - one.z * x) <= SAME);
    if (!known) found.push({ x, z, least: -Infinity, most: room });
    else if (known.x * x + known.z * z > 0) known.most = Math.min(known.most, room);
    else known.least = Math.max(known.least, -room);
  }
  return found.map((one) => ({ ...one, isShut: one.most - one.least <= close }));
}
