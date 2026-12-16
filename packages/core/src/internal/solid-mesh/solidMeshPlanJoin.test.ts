import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidMeshConstraints,
  IAutoMovieSolidMeshPlan,
} from "@automovie/interface";

import type { ISolidMeshProbeIndex } from "../solid-chart-mesh/ISolidMeshProbeIndex";
import { prepareSolidMeshProbeIndex } from "../solid-chart-mesh/prepareSolidMeshProbeIndex";
import type { ISolidMeshPlanComponent } from "./ISolidMeshPlanComponent";
import { solidMeshPlanBridge } from "./solidMeshPlanBridge";
import { solidMeshPlanComponents } from "./solidMeshPlanComponents";
import { solidMeshPlanJoin } from "./solidMeshPlanJoin";
import { solidMeshPlanRefused } from "./solidMeshPlanRefused";
import { solidMeshPlanSortVertices } from "./solidMeshPlanSortVertices";

const period: number = 2 * Math.PI;

/* A face to join, with the bridge count its kept components need. */
interface IFace {
  label: string;
  points: Map<number, readonly [number, number]>;
  constraints: IAutoMovieSolidMeshConstraints.ISegment[];
  holes: ((u: number, v: number) => boolean)[];
  bounds: readonly [number, number, number, number];
  period?: number;
  occupied?: Set<string>;
  bridges: number;
}

/* A face bounded by `bounds` as [u0, v0, u1, v1]; a periodic face bounds only u. */
function face(label: string, bounds: IFace["bounds"], bridges: number, span?: number): IFace {
  return { label, points: new Map(), constraints: [], holes: [], bounds, period: span, bridges };
}

/* Close corners into a ring, reusing a vertex at an equal point; `turn` lifts the closing segment. */
function ring(target: IFace, corners: readonly (readonly [number, number])[], turn: number = 0): void {
  const ids: number[] = corners.map((corner: readonly [number, number]): number => {
    for (const entry of target.points) {
      const [existing, point]: [number, readonly [number, number]] = entry;
      if (point[0] === corner[0] && point[1] === corner[1]) return existing;
    }
    const id: number = target.points.size;
    target.points.set(id, corner);
    return id;
  });
  ids.forEach((a: number, k: number): void => {
    target.constraints.push({ a, b: ids[(k + 1) % ids.length]!, turn: k + 1 === ids.length ? turn : 0 });
  });
}

/* Add an axis-aligned square hole of side `side` at (u, v). */
function square(target: IFace, u: number, v: number, side: number = 1): void {
  ring(target, [[u, v], [u, v + side], [u + side, v + side], [u + side, v]]);
  target.holes.push((x: number, y: number): boolean => x > u && x < u + side && y > v && y < v + side);
}

/* Whether a face keeps (u, v): inside its bounds and outside every hole. */
function keeps(target: IFace): (u: number, v: number) => boolean {
  const [u0, v0, u1, v1] = target.bounds;
  return (u: number, v: number): boolean => {
    if (!(u > u0 && u < u1)) return false;
    const phase: number = target.period === undefined ? v : v - target.period * Math.floor(v / target.period);
    if (target.period === undefined && !(v > v0 && v < v1)) return false;
    return !target.holes.some((hole: (u: number, v: number) => boolean): boolean => hole(u, phase));
  };
}

/* The faces: holes in a strip, a periodic band, an index that appears mid-join and a branching hole. */
function faces(): IFace[] {
  const strip: IFace = face("strip", [0, 0, 14, 4], 3);
  ring(strip, [[0, 0], [14, 0], [14, 4], [0, 4]]);
  for (const u of [2, 6, 10]) square(strip, u, 1.5);
  for (let k: number = 0; k < 14; k++) strip.points.set(strip.points.size, [k + 0.5, 0.5]);

  const band: IFace = face("band", [0, 0, 3, period], 3, period);
  for (const u of [0, 3]) ring(band, [0, 1, 2, 3, 4, 5].map((k: number): readonly [number, number] => [u, (period * k) / 6]), 1);
  square(band, 1, 1, 0.5);
  square(band, 2, 4, 0.5);

  // 15 edges, so the probe index first exists after the first bridge.
  const threshold: IFace = face("threshold", [0, 0, 8, 8], 3);
  ring(threshold, [[0, 0], [8, 0], [8, 8], [0, 8]]);
  square(threshold, 1, 1);
  square(threshold, 5, 5);
  ring(threshold, [[1, 5], [2, 5], [1, 6]]);
  threshold.holes.push((u: number, v: number): boolean => u > 1 && v > 5 && u - 1 + (v - 5) < 1);
  threshold.points.set(threshold.points.size, [4, 4]);
  threshold.points.set(threshold.points.size, [6.5, 1.5]);

  // Two squares meet at one vertex, so one hole walk passes it twice.
  const branching: IFace = face("branching", [0, 0, 7, 4], 1);
  ring(branching, [[0, 0], [7, 0], [7, 4], [0, 4]]);
  square(branching, 2, 1);
  square(branching, 3, 2);
  return [strip, band, threshold, branching];
}

/* The join as it ran before: every bridge read components, probe index and vertex order again. */
function reference(
  target: IFace,
  edges: IAutoMovieSolidMeshConstraints.ISegment[],
): IAutoMovieResult<ISolidMeshPlanComponent[], IAutoMovieSolidMeshPlan.IError, null> {
  const within: (u: number, v: number) => boolean = keeps(target);
  const initial: IAutoMovieResult<ISolidMeshPlanComponent[], IAutoMovieGeometryError, null> =
    solidMeshPlanComponents(target.points, edges, within, target.period);
  if (!initial.success) return solidMeshPlanRefused(initial);
  let current: ISolidMeshPlanComponent[] = initial.value;
  while (current.some((component: ISolidMeshPlanComponent): boolean => !component.outer)) {
    const index: ISolidMeshProbeIndex | undefined =
      edges.length >= 16 ? (prepareSolidMeshProbeIndex(target.points, edges) ?? undefined) : undefined;
    const joined: IAutoMovieResult<IAutoMovieSolidMeshConstraints.ISegment, IAutoMovieGeometryError, null> =
      solidMeshPlanBridge(
        target.points,
        edges,
        current,
        current.findIndex((component: ISolidMeshPlanComponent): boolean => !component.outer),
        within,
        target.period,
        target.occupied,
        1,
        index,
        index !== undefined && target.points.size >= 16
          ? (solidMeshPlanSortVertices(target.points) ?? undefined)
          : undefined,
      );
    if (!joined.success) return solidMeshPlanRefused(joined);
    edges.push(joined.value);
    const next: IAutoMovieResult<ISolidMeshPlanComponent[], IAutoMovieGeometryError, null> =
      solidMeshPlanComponents(target.points, edges, within, target.period);
    if (!next.success) return solidMeshPlanRefused(next);
    if (next.value.length >= current.length)
      return solidMeshPlanRefused("visibility bridge did not merge kept boundary components");
    current = next.value;
  }
  return { success: true, value: current };
}

/* Join `target` both ways and require the same result and bridges. */
function compare(target: IFace): IAutoMovieSolidMeshConstraints.ISegment[] {
  const joinedEdges: IAutoMovieSolidMeshConstraints.ISegment[] = [...target.constraints];
  const readEdges: IAutoMovieSolidMeshConstraints.ISegment[] = [...target.constraints];
  const joined: IAutoMovieResult<ISolidMeshPlanComponent[], IAutoMovieSolidMeshPlan.IError, null> =
    solidMeshPlanJoin(target.points, joinedEdges, keeps(target), target.period, target.occupied, 1);
  assert.deepEqual(joined, reference(target, readEdges), target.label);
  assert.deepEqual(joinedEdges, readEdges, `${target.label} edges`);
  assert.equal(joinedEdges.length - target.constraints.length, target.bridges, `${target.label} bridges`);
  return joinedEdges.slice(target.constraints.length);
}

describe("solidMeshPlanJoin", () => {
  test("joins as reading every component again after each bridge would", () => {
    for (const target of faces()) {
      const bridges: IAutoMovieSolidMeshConstraints.ISegment[] = compare(target);
      // Occupying the first bridge's pair makes both ways choose another.
      const first: IAutoMovieSolidMeshConstraints.ISegment = bridges[0]!;
      target.occupied = new Set([`${Math.min(first.a, first.b)}/${Math.max(first.a, first.b)}`]);
      target.label += " occupied";
      assert.notDeepEqual(compare(target)[0], first, target.label);
    }
  });

  test("refuses as reading every component again would", () => {
    const blocked: IFace = face("blocked", [0, 0, 1, period], 0, period);
    for (const u of [0, 1]) ring(blocked, [0, 1, 2, 3].map((k: number): readonly [number, number] => [u, (period * k) / 4]), 1);
    blocked.occupied = new Set();
    for (let a: number = 0; a < 4; a++) for (let b: number = 4; b < 8; b++) blocked.occupied.add(`${a}/${b}`);
    const joined: IAutoMovieResult<ISolidMeshPlanComponent[], IAutoMovieSolidMeshPlan.IError, null> =
      solidMeshPlanJoin(blocked.points, [...blocked.constraints], keeps(blocked), period, blocked.occupied, 1);
    assert.ok(!joined.success);
    assert.deepEqual(joined, reference(blocked, [...blocked.constraints]));
  });
});
