import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsClearanceReading } from "@automovie/physics";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { refuseWay } from "../path-laying/refuseWay";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { takeStaged } from "../staged-answers/takeStaged";
import type { IMeasuringScene } from "./IMeasuringScene";
import type { IMovedFrame } from "./IMovedFrame";
import type { ISolidGap } from "./ISolidGap";
import { bodyOfSolid } from "./bodyOfSolid";
import { moveFrameColumns } from "./moveFrameColumns";

/**
 * Read some pairs of solids at one pose with the change of each distance.
 *
 * The nearest points `A` and `B` are fixed in their links for the length of one step, so with
 * the direction `n` from `a` to `b` a distance changes by `n . (vB - vA)`. A pair whose body has
 * no pose is left out and told, and so is one without a distance.
 *
 * @param numbers The pairs, by their number in the solids.
 * @param near Metres beside its gap beyond which a pair is only bounded, or `null` when every
 *   distance is wanted.
 */
export function readSolids(
  scene: IMeasuringScene,
  { bodies, first, pairs }: AutoMovieKinematicsStatementMeasuring.ISolids,
  numbers: readonly number[],
  near: number | null,
  findings: StagedFinding[],
): readonly ISolidGap[] {
  const places: Float64Array = new Float64Array(7 * bodies.links.length);
  for (let body: number = 0; body < first.length; ++body) {
    const start: number = first[body]!;
    const swept = scene.placing.links[body];
    if (start >= 0 && swept) places.set(swept.frames, 7 * start);
  }
  const valid: number[] = [];
  for (let i: number = 0; i < numbers.length; ++i) {
    const number: number = numbers[i]!;
    const { pair } = pairs[number]!;
    const bodyA: number = bodyOfSolid(first, pair.a);
    if (bodyA < 0 || !scene.placing.links[bodyA]) {
      findings.push(...refuseWay(
        "AutoMovieKinematicsStatementMeasuring.measure",
        {
          kind: "missing", value: pair.a, expected: "The pose of both bodies of a pair",
          reason: `Pair ${number} of the solids names link ${pair.a}, and its body has no pose at this moment.`,
          fix: "Place that body first, or leave the pair out while it is absent.",
        },
        ["solids", "pairs", number],
      ).errors);
      continue;
    }
    const bodyB: number = bodyOfSolid(first, pair.b);
    if (bodyB < 0 || !scene.placing.links[bodyB]) {
      findings.push(...refuseWay(
        "AutoMovieKinematicsStatementMeasuring.measure",
        {
          kind: "missing", value: pair.b, expected: "The pose of both bodies of a pair",
          reason: `Pair ${number} of the solids names link ${pair.b}, and its body has no pose at this moment.`,
          fix: "Place that body first, or leave the pair out while it is absent.",
        },
        ["solids", "pairs", number],
      ).errors);
      continue;
    }
    valid.push(number);
  }
  if (valid.length === 0) return [];

  // Deduplicate identical directed `(type, a, b, gap)` clearance reads and scatter results in original order.
  const uniquePairs: AutoMoviePhysicsClearanceReading.IProps["pairs"][number][] = [];
  const keyToUnique: Map<string, number> = new Map();
  const placedToUnique: Int32Array = new Int32Array(valid.length);
  for (let i: number = 0; i < valid.length; ++i) {
    const p = pairs[valid[i]!]!.pair;
    const key: string = `${p.type}:${p.a}:${p.b}:${p.gap}`;
    let u: number | undefined = keyToUnique.get(key);
    if (u === undefined) {
      u = uniquePairs.length;
      keyToUnique.set(key, u);
      uniquePairs.push(p);
    }
    placedToUnique[i] = u;
  }
  const readUnique: readonly (AutoMoviePhysicsClearanceReading.IReading | null)[] = takeStaged(
    AutoMoviePhysicsClearanceReading.read({
      bodies,
      places,
      pairs: uniquePairs,
      ...(near === null ? {} : { near }),
    }),
    findings,
  );
  // For upper-only clearance goals (`least === -Infinity`), `boundSolids` constrains only the
  // single nearest pair (first minimum in declaration order) and leaves every other pair at
  // `[-Infinity, Infinity]`. Skip `moveFrameColumns` and dense Jacobian assembly for pairs that
  // are strictly non-nearest across every upper-only statement referencing them and unused elsewhere.
  const upperOnly: ReadonlySet<number> | undefined =
    near === null &&
    scene.upperOnlySolids !== undefined &&
    scene.upperOnlySolids.size > 0
      ? scene.upperOnlySolids
      : undefined;
  let needsJacobian: Uint8Array | null = null;
  if (upperOnly !== undefined) {
    needsJacobian = new Uint8Array(uniquePairs.length);
    const bestIndexByStatement: Map<number, number> = new Map();
    const bestDistByStatement: Map<number, number> = new Map();
    for (let index: number = 0; index < valid.length; ++index) {
      const u: number = placedToUnique[index]!;
      const reading = readUnique[u];
      if (reading === null || reading === undefined) continue;
      const statement: number | null = pairs[valid[index]!]!.statement;
      if (
        statement === null ||
        !upperOnly.has(statement) ||
        !(reading.distance >= -Infinity)
      ) {
        needsJacobian[u] = 1;
        continue;
      }
      const prevBest: number | undefined = bestDistByStatement.get(statement);
      if (prevBest === undefined || reading.distance < prevBest) {
        bestDistByStatement.set(statement, reading.distance);
        bestIndexByStatement.set(statement, index);
      }
    }
    for (const bestIndex of bestIndexByStatement.values())
      needsJacobian[placedToUnique[bestIndex]!] = 1;
  }

  const moved: Map<number, IMovedFrame | null> = new Map();
  const movedOf = (solid: number): IMovedFrame | null => {
    if (moved.has(solid)) return moved.get(solid)!;
    const body: number = bodyOfSolid(first, solid);
    const frame: IAutoMovieResolvedFrameFixed = {
      type: "fixed",
      body,
      link: solid - first[body]!,
      site: -1,
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    const there: IMovedFrame | null = takeStaged(
      moveFrameColumns(scene, frame),
      findings,
    );
    moved.set(solid, there);
    return there;
  };
  const count: number = scene.width + 1;
  const r1: number = count;
  const r2: number = 2 * count;
  const r3: number = 3 * count;
  const r4: number = 4 * count;
  const r5: number = 5 * count;
  let sharedZeroChange: Float64Array | null = null;
  const uniqueGaps: (Omit<ISolidGap, "pair"> | null)[] = new Array(uniquePairs.length);
  const add = (
    change: Float64Array,
    { at, columns }: IMovedFrame,
    point: IAutoMovieVector3,
    nx: number,
    ny: number,
    nz: number,
    sign: 1 | -1,
  ): void => {
    const x: number = point.x - at.position.x;
    const y: number = point.y - at.position.y;
    const z: number = point.z - at.position.z;
    const p0: number = sign * nx;
    const p1: number = sign * ny;
    const p2: number = sign * nz;
    const p3: number = sign * (y * nz - z * ny);
    const p4: number = sign * (z * nx - x * nz);
    const p5: number = sign * (x * ny - y * nx);
    for (let column: number = 0; column < count; ++column) {
      let acc: number = change[column]!;
      acc += p0 * columns[column]!;
      acc += p1 * columns[r1 + column]!;
      acc += p2 * columns[r2 + column]!;
      acc += p3 * columns[r3 + column]!;
      acc += p4 * columns[r4 + column]!;
      acc += p5 * columns[r5 + column]!;
      change[column] = acc;
    }
  };
  for (let u: number = 0; u < uniquePairs.length; ++u) {
    const reading = readUnique[u];
    if (reading === null || reading === undefined) {
      uniqueGaps[u] = null;
      continue;
    }
    const { distance, exact, pointA, pointB, normal } = reading;
    const { a: linkA, b: linkB, gap } = uniquePairs[u]!;
    // Discard proven-far inexact kept bounds before forming frame columns or Jacobians.
    if (near !== null && !exact && distance > gap + near) {
      uniqueGaps[u] = null;
      continue;
    }
    if (needsJacobian !== null && needsJacobian[u] === 0) {
      sharedZeroChange ??= new Float64Array(count);
      uniqueGaps[u] = { distance, exact, change: sharedZeroChange, drifts: false };
      continue;
    }
    const a: IMovedFrame | null = movedOf(linkA);
    const b: IMovedFrame | null = a === null ? null : movedOf(linkB);
    if (a === null || b === null) {
      uniqueGaps[u] = null;
      continue;
    }
    const change: Float64Array = new Float64Array(count);
    add(change, b, pointB, normal.x, normal.y, normal.z, 1);
    add(change, a, pointA, normal.x, normal.y, normal.z, -1);
    uniqueGaps[u] = { distance, exact, change, drifts: a.drifts && b.drifts };
  }
  const out: ISolidGap[] = [];
  for (let index: number = 0; index < valid.length; ++index) {
    const gap = uniqueGaps[placedToUnique[index]!] ?? null;
    if (gap === null) continue;
    out.push({ pair: valid[index]!, ...gap });
  }
  return out;
}
