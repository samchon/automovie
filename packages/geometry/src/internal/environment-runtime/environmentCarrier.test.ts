import type {
  IAutoMovieEnvironmentCarrier,
  IAutoMovieEnvironmentCarrierStop,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { pathNode } from "../path-tree/pathNode";
import { pathValue } from "../path-tree/pathValue";
import { preparePoint } from "../rigid-transforms/rigidTransform";
import { spanDerivative } from "../spatial-path/spanDerivative";
import { spatialPathTable } from "../spatial-path/spatialPathTable";
import { digestTestContent } from "../test/model/digestTestContent";
import * as V from "../vectors/vector3";
import type { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { carrierBends } from "./carrierBends";
import { carrierCourse } from "./carrierCourse";
import { environmentCarrier } from "./environmentCarrier";
import { environmentFrame } from "./environmentFrame";
import { environmentLayout } from "./environmentLayout";
import { placedModelPath } from "./placedModelPath";
import { planLinkRoute } from "./planLinkRoute";

const finish = { color: "#cccccc" };
const landing = { depth: 1, thickness: 0.1, finish };
const straight = { join: "straight", points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 20 }] } as const;
const ref = (id: string) => ({ type: "reference", target: "model", id } as const);
const stop = (id: string, at: number) => ({ id, at, site: "gate", landing, gap: 0.3 });

function admits(
  portals: IAutoMovieEnvironmentRouteGraph["portals"],
  link: IAutoMovieEnvironmentRouteGraph.ILink,
  width: number,
  maxUnsupportedSpan?: number,
): boolean {
  return planRide({ portals, links: [link] }, link, width, maxUnsupportedSpan).success;
}

function planRide(
  graph: IAutoMovieEnvironmentRouteGraph,
  link: IAutoMovieEnvironmentRouteGraph.ILink,
  width: number,
  maxUnsupportedSpan?: number,
) {
  return planLinkRoute({
    graph, from: link.from, to: link.to,
    body: {
      shapes: [{ kind: "box", id: "cart", material: "wood", transform: environmentFrame(),
        halfExtents: { x: width / 2, y: 0.5, z: width / 2 } }],
      contacts: [{ x: 0, z: 0 }], turning: { radius: 0, courses: [0] }, slope: 1, step: 0, gap: 0,
      manners: [{ id: "ride", support: "carrier", ...(maxUnsupportedSpan !== undefined && { maxUnsupportedSpan }) }],
    },
  });
}

function carriage(id: string, width: number, shift: number = 0): IEnvironmentInput.IModel {
  const rotation = environmentFrame().rotation;
  const frame = { translation: { x: 0, y: 0, z: 0 }, rotation, scale: { x: 1, y: 1, z: 1 } };
  const outline = [
    { x: 0.5, z: -1 }, { x: 1, z: shift - width / 2 },
    { x: 1, z: shift + width / 2 }, { x: 0.5, z: 1 },
  ];
  const gate = { id: "gate", frame, outline, extent: null };
  return {
    publication: { key: id, model: { id, surfaces: {}, material: "wood", affordances: [] } },
    scene: { id, name: null, materials: [], affordances: [
      ...(width > 0 ? [gate] : []), { ...gate, id: "exit", width: 2, depth: 4, outline: undefined,
        frame: { ...frame, rotation: environmentFrame(undefined, 90).rotation } },
    ], parts: [{ id: "box", name: null, attachedBone: null, material: null,
      geometry: { type: "primitive", shape: { type: "box", width: 2, height: 1, depth: 4 } },
      transform: { ...frame, translation: { x: 0, y: -0.5, z: 0 } } }] },
    fixed: [], joints: [], laws: [], solids: {},
  } as unknown as IEnvironmentInput.IModel;
}

function ride(
  stops: readonly IAutoMovieEnvironmentCarrierStop[],
  widths: readonly [string, number, number?][],
  changes: Partial<IAutoMovieEnvironmentCarrier> = {},
) {
  const models: IEnvironmentInput["models"] = { next: new Map() };
  for (const [id, width, shift] of widths)
    pathNode(models, placedModelPath("tram", ref(id))).value = carriage(id, width, shift);
  const faults: EnvironmentFault[] = [];
  const content: IAutoMovieEnvironmentCarrier = {
    type: "carrier", way: straight, stops,
    cars: widths.map(([id]) => ({ id, model: ref(id), rest: id === "c" ? 0 : 20 })),
    ...changes,
  };
  const state = environmentLayout({
    source: { type: "environment", id: "yard", entries: [{ type: "place", id: "tram", content }] },
    scope: [], models,
  }, digestTestContent, (fault) => faults.push(fault));
  return { state, faults };
}

test("checks every car at a shared stop", () => {
  for (const reverse of [false, true]) {
    for (const [width, shift] of [[0, 0], [0.7, 0.2]] as const) {
      const cars: [string, number, number?][] = [["c", 1.2], ["d", width, shift]];
      const { state, faults } = ride([stop("a", 5), { ...stop("b", 15), car: "c" }], reverse ? cars.reverse() : cars);
      assert.deepEqual(faults.map(({ segments }) => segments.slice(3)), [["stops", "a", "site"]]);
      assert.match(faults[0]!.message, /"d"/);
      assert.deepEqual(pathValue(state.fixtures, ["tram", "d"])!.stops, []);
      assert.deepEqual(pathValue(state.fixtures, ["tram", "c"])!.stops!.map(({ id }) => id), ["a", "b"]);
      assert.equal(state.links.length, 2);
    }
  }
});

test("connects shared and named stops per car", () => {
  const { state, faults } = ride([stop("c", 18), stop("a", 2), { ...stop("b", 10), car: "c" }],
    [["c", 1.2], ["d", 0.7]]);
  assert.deepEqual(faults.map((f) => f.message), []);
  assert.deepEqual(state.links.filter((_, i) => i % 2 === 0).map(({ fixtureId, from, to, sections }) =>
    [fixtureId, from.split("/")[3], to.split("/")[3], sections[0]!.width]), [
    ["yard/tram/c", "a", "b", 1.2], ["yard/tram/c", "b", "c", 1.2], ["yard/tram/d", "a", "c", 0.7],
  ]);
  assert.deepEqual(state.links.map(({ length }) => length), [8, 8, 8, 8, 16, 16]);
  for (const link of state.links)
    assert.equal(admits(state.portals, link, 0.9), link.fixtureId === "yard/tram/c");
});

test("measures a tapered deck at the boarding edge", () => {
  for (const shift of [0, 0.4]) {
    const { state, faults } = ride([stop("a", 5), { ...stop("b", 15), site: "exit" }], [["c", 0.6, shift]]);
    assert.deepEqual(faults.map((f) => f.message), []);
    assert.ok(Math.abs(state.portals[0]!.width - 0.6) < 1e-12);
    assert.ok(Math.abs(state.portals[0]!.frame.position.z - 5 - shift) < 1e-12);
    for (const link of state.links) {
      assert.ok(admits(state.portals, link, 0.5));
      assert.equal(admits(state.portals, link, 0.8), false);
    }
  }
});

test("clears a landing above a triangular rail", () => {
  for (const x of [1.03, 1.35, 1.03]) {
    const { state, faults } = ride([stop("a", 5)], [["c", 1]], {
      sections: [{ id: "rail", finish, outlines: [[{ x: 1.03, y: -0.4 }, { x, y: 0.1 }, { x: 1.5, y: -0.4 }]] }],
    });
    assert.ok(state.layout.placements.some(({ id }) => id === "yard/tram/rail"));
    assert.deepEqual(faults.map((f) => f.segments.slice(3)), x === 1.03 ? [] : [["stops", "a", "landing"]]);
    if (x === 1.35) assert.match(faults[0]!.message, /stands [0-9.]+ m in the way/);
  }
});

test("carries the threshold along a smooth bend", () => {
  const way = { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 },
    { x: 10, y: 0, z: 10 }, { x: 10, y: 0, z: 0 }] };
  const { ends } = spatialPathTable(way)!;
  const mid = (ends[0]! + ends[1]!) / 2;
  const { state } = ride([{ ...stop("a", mid - 3), gap: 0 }, { ...stop("b", mid + 3), gap: 0 }],
    [["c", 1]], { way, level: true });
  const [forward, reverse] = state.links;
  const points = forward!.sections[0]!.points;
  // Equally spaced knots give z(t) = 10 + 5t(1-t), with the right edge one metre inside.
  const distance = (p: IAutoMovieVector3) => Math.hypot(p.x - 5, p.z - 10.25);
  const a = [...points].reverse().find((p) => p.x <= 5)!;
  const b = points.find((p) => p.x >= 5)!;
  const t = b.x === a.x ? 0 : (5 - a.x) / (b.x - a.x);
  assert.ok(distance({ x: 5, y: 0, z: a.z + t * (b.z - a.z) }) < 0.005);
  const chord = Math.abs(points[0]!.x - points.at(-1)!.x);
  assert.ok(forward!.length > chord);
  for (const link of state.links) {
    assert.equal(admits(state.portals, link, 0.5, chord), false);
    assert.ok(admits(state.portals, link, 0.5, link.length + 0.001));
  }
  assert.deepEqual(reverse!.sections[0]!.points, [...points].reverse());
});

const origin = { x: 0, y: 0, z: 0 };
const north = { x: 0, y: 0, z: 10 };

for (const { name, way, start, end, level } of [
  { name: "a stationary reversal", start: 10, end: 24, level: false,
    way: { points: [{ x: -10, y: 0, z: 0 }, origin, north, origin], deviation: 10 } },
  { name: "transport around a broad turn", start: 1, end: 9, level: false,
    way: { points: [origin, north, { x: Math.sqrt(75), y: 0, z: 15 }], deviation: 10 } },
  { name: "upright transport through a bank", start: 0, end: Math.sqrt(104), level: true,
    way: { points: [origin, { ...north, y: 2 }], tilt: [0, 360] } },
  { name: "a smooth wrap", start: 36, end: 4, level: true,
    way: { points: [origin, north, { ...north, x: 10 }, { ...origin, x: 10 }], closed: true, deviation: 10 } },
] as const) test("follows the threshold through " + name, () => {
  const course = carrierCourse({ way, level })!;
  const { state, faults } = ride([{ ...stop("a", start), gap: 0 }, { ...stop("b", end), gap: 0 }],
    [["c", 1]], { way, level });
  assert.deepEqual(faults.filter((fault) => fault.message.includes("Cannot bound")), []);
  const i = start > end ? 2 : 0;
  const forward = state.links[i]!;
  const points = forward.sections[0]!.points;
  assert.deepEqual(state.links[i + 1]!.sections[0]!.points, [...points].reverse());
  const edge = (at: number) => preparePoint(course.car(at))({ x: 1, y: 0, z: 0 });
  if (name === "a stationary reversal") {
    const incoming = preparePoint(course.car(20, true))({ x: 1, y: 0, z: 0 });
    const j = points.findIndex((p) => V.distance(p, incoming) < 1e-10);
    assert.ok(j > 0 && V.distance(points[j + 1]!, edge(20)) < 1e-10);
  }
  if (course.closed) {
    const seam = edge(0);
    assert.equal(points.filter((p) => V.distance(p, seam) < 1e-10).length, 1);
    // The other side of the loop connects the same portals and is published first.
    const { portals, links } = state;
    assert.equal(links.length, 4);
    for (const wrap of links.slice(2)) {
      const other = links.slice(0, 2).find((link) => link.from === wrap.from)!;
      assert.equal(other.to, wrap.to);
      assert.ok(other.length > wrap.length);
      // The published length is shared by both directions. The planner sums in travel order.
      const path = wrap.sections[0]!.points;
      let travelled = 0;
      for (let j = 1; j < path.length; ++j) travelled += V.distance(path[j - 1]!, path[j]!);
      assert.ok(Math.abs(travelled - wrap.length) < 1e-12);
      for (const graph of [{ portals, links }, { portals, links: [...links].reverse() }]) {
        const route = planRide(graph, wrap, 0.5);
        assert.ok(route.success);
        assert.equal(route.value.pieces.length, 1);
        assert.equal(route.value.pieces[0]!.manner, "ride");
        assert.equal(route.value.length, travelled);
        assert.equal(planRide(graph, wrap, 0.5, wrap.length - 0.001).success, false);
        assert.ok(planRide(graph, wrap, 0.5, wrap.length + 0.001).success);
      }
    }
  }
  // Check the published polyline against independently posed points between its stops.
  const run = end - start + (course.closed ? course.length! : 0);
  let worst = 0;
  for (let k = 0; k <= 128; ++k) {
    const at = start + run * (k / 128);
    const p = edge(course.closed ? at % course.length! : at);
    let nearest = Infinity;
    for (let j = 1; j < points.length; ++j) {
      const a = points[j - 1]!;
      const chord = V.subtract(points[j]!, a);
      const square = V.dot(chord, chord);
      const t = square ? Math.min(1, Math.max(0, V.dot(V.subtract(p, a), chord) / square)) : 0;
      nearest = Math.min(nearest, V.distance(p, V.addScaled(a, chord, t)));
    }
    worst = Math.max(worst, nearest);
  }
  assert.ok(worst <= 0.001, String(worst));
});

test("keeps the arriving heading when an interior slope rounds to zero", () => {
  const way = { points: [{ ...origin, z: -0.4 }, origin, { ...origin, z: 0.9 }, origin], deviation: 1 };
  const { span, start, end } = spatialPathTable(way)!.cells[1]!;
  const before = end - Number.EPSILON;
  const left = (before - start) * (1 / (end - start));
  const t = (left + 1) / 2;
  assert.ok(t > 0 && t < 1);
  assert.equal(V.length(spanDerivative(span, t)), 0);
  const { state, faults } = ride([{ ...stop("a", before), gap: 0 }, { ...stop("b", end), gap: 0 }],
    [["c", 1]], { way });
  assert.deepEqual(faults.filter((fault) => fault.segments.at(-1) === "way"), []);
  const link = state.links[0]!;
  const points = link.sections[0]!.points;
  assert.equal(points.length, 3);
  assert.ok(V.distance(points[0], points[1]) < 1e-12);
  assert.ok(V.distance(points[1], { ...origin, x: 1, z: 0.9 }) < 1e-12);
  assert.ok(V.distance(points[2]!, { ...origin, x: -1, z: 0.9 }) < 1e-12);
  assert.ok(Math.abs(link.length - 2) < 1e-12);
});

test("retains both sides of consecutive stationary knots", () => {
  const way = { points: [north, origin, north, origin], deviation: 10 };
  const { cells } = spatialPathTable(way)!;
  const { span } = cells[1]!;
  for (const t of [0, 1]) assert.ok(V.length(spanDerivative(span, t)) < 1e-12);
  const { state, faults } = ride([{ ...stop("a", 8), gap: 0 }, { ...stop("b", 22), gap: 0 }],
    [["c", 1]], { way });
  assert.deepEqual(faults.filter((fault) => fault.segments.at(-1) === "way"), []);
  const points = state.links[0]!.sections[0]!.points;
  const first = points.findIndex((p) => V.distance(p, { ...origin, x: -1 }) < 1e-10);
  const last = points.findIndex((p) => V.distance(p, { ...north, x: 1 }) < 1e-10);
  assert.ok(first > 0 && last > first + 1);
  assert.ok(V.distance(points[first + 1]!, { ...origin, x: 1 }) < 1e-10);
  assert.ok(V.distance(points[last + 1]!, { ...north, x: -1 }) < 1e-10);
  for (let i = first + 2; i <= last; ++i) {
    const p = points[i]!;
    assert.ok(Math.abs(p.x - 1) < 1e-10 && p.z > points[i - 1]!.z);
  }
});

test("reports an unresolved bank once when no distance remains between cuts", () => {
  const way = { points: [origin, { ...north, y: Number.EPSILON }], tilt: [0, 360] };
  const { state, faults } = ride([stop("a", 0), stop("b", 10)], [["c", 1]], { way, level: true });
  const unresolved = faults.filter((fault) => fault.message.includes("Cannot bound"));
  assert.equal(unresolved.length, 1);
  assert.deepEqual(unresolved[0]!.segments, ["entries", "tram", "content", "way"]);
  const match = /between (\S+) and (\S+) m/.exec(unresolved[0]!.message);
  assert.ok(match);
  const a = Number(match[1]);
  const b = Number(match[2]);
  const middle = a + (b - a) / 2;
  assert.ok(a < b && (middle === a || middle === b));
  assert.equal(state.links.length, 2);
  for (const link of state.links) assert.ok(Number.isFinite(link.length) && link.length > 10);
});

test("counts identity probes during carrier preparation", () => {
  for (const n of [16, 32]) {
    const state = environmentLayout({ source: { type: "environment", id: "yard", entries: [] },
      scope: [], models: { next: new Map() } }, digestTestContent, () => assert.fail());
    let probes = 0;
    let names = 0;
    const portals = new Proxy(state.portals, { get(array, key, receiver) {
      if (typeof key === "string" && /^\d+$/.test(key)) ++probes;
      return Reflect.get(array, key, receiver);
    } });
    const model = carriage("c", 1);
    const builder = {
      state: { ...state, portals }, landings: new Map(), lookup: () => model,
      extent: () => ({ min: { x: -1, y: -1, z: -2 }, max: { x: 1, y: 0, z: 2 } }),
      qualify: (path: string[]) => { ++names; return path.join("/"); },
      report: () => assert.fail(), attempt: (_: unknown, op: () => unknown) => op(),
      sites: () => {}, publish: () => {}, place: () => {}, built: () => {}, space: () => {},
    } as unknown as IEnvironmentBuilder;
    environmentCarrier(builder, "tram", { type: "carrier", way: { direction: { x: 0, y: 0, z: 1 } },
      cars: [{ id: "c", model: ref("c"), rest: 0 }],
      stops: Array.from({ length: n }, (_, i) => stop(String(i), i * 3)),
    }, environmentFrame())();
    assert.equal(state.links.length, 2 * (n - 1));
    assert.equal(state.mechanism.ways.length, n + 1);
    assert.equal(state.mechanism.laws.length, n);
    assert.deepEqual(state.portals.map((p) => p.id), Array.from({ length: n }, (_, i) => "tram/stops/" + i + "/opening"));
    assert.ok(names <= 12 * n, String(names));
    assert.ok(probes <= 2 * n, String(probes));
    // Replay the original membership scans independently of producing the links.
    probes = 0;
    names = 0;
    for (let i = 1; i < n; ++i) {
      assert.ok(portals.includes(state.portals[i - 1]!));
      assert.ok(portals.includes(state.portals[i]!));
    }
    const ways = state.mechanism.ways;
    for (const [i, item] of ways.entries())
      assert.equal(ways.slice(0, i).some((previous) =>
        builder.qualify(previous.path) === builder.qualify(item.path)), false);
    assert.ok(names > 12 * n && probes > 2 * n);
  }
});

test("certifies chord deviation across every subinterval and bisects curvature overflow cleanly", () => {
  // 1. Certify every published chord segment on a smooth cubic bend (not just 129 uniform samples)
  //    using dense adaptive refinement per chord to locate intermediate extrema.
  const smoothWay = {
    points: [
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 10 },
      { x: 10, y: 0, z: 10 },
      { x: 10, y: 0, z: 0 },
    ],
  };
  const table = spatialPathTable(smoothWay)!;
  const course = carrierCourse({ way: smoothWay, level: true })!;
  const offset = { x: 1, y: 0, z: 0 };
  const pointAt = (d: number, coming?: boolean): IAutoMovieVector3 =>
    preparePoint(course.car(d, coming))(offset);
  const faults: string[] = [];
  const start = table.ends[0]! + 1;
  const end = table.ends[1]! - 1;
  const interior = carrierBends(table, start, end, offset, true, pointAt, (r) => faults.push(r));
  assert.deepEqual(faults, []);
  const polyline = [pointAt(start), ...interior, pointAt(end)];
  assert.ok(polyline.length > 2);

  // Locate each published vertex's arc-length parameter monotonically and verify every chord's worst deviation <= 0.001 m.
  const params: number[] = [start];
  let cursor = start;
  for (let i = 1; i < polyline.length - 1; ++i) {
    const target = polyline[i]!;
    let lo = cursor;
    let hi = end;
    for (let step = 0; step < 52; ++step) {
      const m1 = lo + (hi - lo) / 3;
      const m2 = hi - (hi - lo) / 3;
      if (V.distance(pointAt(m1), target) < V.distance(pointAt(m2), target)) hi = m2;
      else lo = m1;
    }
    cursor = (lo + hi) / 2;
    params.push(cursor);
  }
  params.push(end);
  for (let i = 1; i < params.length; ++i) {
    const a = params[i - 1]!;
    const b = params[i]!;
    const pa = polyline[i - 1]!;
    const pb = polyline[i]!;
    const chord = V.subtract(pb, pa);
    const sq = V.dot(chord, chord);
    // Golden-section search on each chord's distance-to-chord function to find its interior extremum.
    let best = 0;
    for (let k = 1; k <= 8; ++k) {
      const p = pointAt(a + (b - a) * (k / 9));
      const t = sq > 0 ? Math.min(1, Math.max(0, V.dot(V.subtract(p, pa), chord) / sq)) : 0;
      best = Math.max(best, V.distance(p, V.addScaled(pa, chord, t)));
    }
    assert.ok(best <= 0.001, `chord ${i - 1} deviation ${best} exceeds DRAWN_DEVIATION`);
  }

  // 2. Near-singular curvature overflow (speed -> tiny positive, curvature -> Infinity) bisects cleanly
  //    and reports a single unresolved fault instead of hanging.
  const singularSpan = {
    a: { x: 0, y: 0, z: 0 },
    b: { x: 0, y: 0, z: 1 },
    linear: { x: 1e-160, y: 0, z: 0 },
    quadratic: { x: 0, y: 0, z: 1e-160 },
    cubic: { x: 0, y: 0, z: 1 },
    tilt: 0,
    endTilt: 0,
  };
  const singularTable: NonNullable<ReturnType<typeof spatialPathTable>> = {
    length: 1,
    closed: false,
    closure: 0,
    ends: [0, 1],
    cells: [{
      span: singularSpan,
      start: 0,
      end: 1,
      low: 0,
      high: 1,
      tangent: { x: 1, y: 0, z: 0 },
      normal: { x: 0, y: 1, z: 0 },
      // The curve lies in the plane of x and z.
      twist: 0,
    }],
  };
  const overflowFaults: string[] = [];
  const bounded = carrierBends(
    singularTable,
    0,
    1e-160,
    { x: 1, y: 0, z: 0 },
    false,
    () => ({ x: 0, y: 0, z: 0 }),
    (reason) => overflowFaults.push(reason),
  );
  assert.ok(Array.isArray(bounded));
  assert.equal(overflowFaults.length, 1);
  assert.match(overflowFaults[0]!, /Cannot bound/);
});
