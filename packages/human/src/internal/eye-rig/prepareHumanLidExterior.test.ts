import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector, type AutoMovieGeometryHarmonicFieldOperations } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanLidPoint } from "./IHumanLidPoint";
import type { IHumanLidRig } from "./IHumanLidRig";
import type { IHumanLidSample } from "./IHumanLidSample";
import type { IHumanLidShift } from "./IHumanLidShift";
import { prepareHumanGlobeRadius } from "./prepareHumanGlobeRadius";
import { prepareHumanGlobeSegment } from "./prepareHumanGlobeSegment";
import { prepareHumanLidExterior } from "./prepareHumanLidExterior";

type Exterior = ReturnType<typeof prepareHumanLidExterior>;

type Ring = readonly [x: number, rho: number];

function section(rings: readonly Ring[], x: number, rho: number): number {
  const a = AutoMovieGeometryMath.atan2(rho, x);
  const above = rings.findIndex(([u, v]) => AutoMovieGeometryMath.atan2(v, u) > a);
  if (a <= AutoMovieGeometryMath.atan2(rings[0]![1], rings[0]![0])) return 0;
  return above < 0 ? rings.length - 2 : above - 1;
}

function rayRadius(rings: readonly Ring[], x: number, rho: number): number {
  const i = section(rings, x, rho);
  const [ax, ar] = rings[i]!;
  const [bx, br] = rings[i + 1]!;
  const length = AutoMovieGeometryMath.hypot(x, rho);
  // Keep the signed zero of the oriented line at equal ring coordinates.
  const dr = -(br - ar);
  const dx = -(bx - ax);
  const det = x / length * dr - rho / length * dx;
  return Math.abs(det) < 1e-18
    ? AutoMovieGeometryMath.hypot(ax, ar)
    : (ax * dr - ar * dx) / det;
}

test.each([8, 16])("Bound lid matching and reuse rest lengths without changing globe segments for %i rays", (count) => {
  const rings: Ring[] = [[1, 0], [1, 1], [0, 2], [-1, 1], [-1, 0]];
  const rays: Ring[] = [[1, 0.2], [1, 0.3], [-1, 2], [-1, 0.3], [1, 2], [2, 1]];
  let angularReads = 0;
  const angles = new Proxy(Float64Array.from(rings, ([x, r]) => AutoMovieGeometryMath.atan2(r, x)), {
    get(target, key) {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++angularReads;
      return Reflect.get(target, key, target);
    },
  });
  const knots = Float64Array.from(rings.slice(1, -1).flatMap(([x, r]) => {
    const length = AutoMovieGeometryMath.hypot(x, r);
    return [x / length, r / length];
  }));
  let axisReads = 0;
  const locate = prepareHumanGlobeSegment(angles, new Proxy(knots, {
    get(target, key) {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++axisReads;
      return Reflect.get(target, key, target);
    },
  }));
  const globe = prepareHumanGlobeRadius(rings.flatMap(([x, r]) => [x, r, 0]));
  assert.ok(angularReads <= 2);
  let requests = 0;
  for (let i = 0; i < count; ++i) {
    const [x, r] = rays[i % rays.length]!;
    angularReads = 0;
    const length = AutoMovieGeometryMath.hypot(x, r);
    assert.equal(locate(x, r, x / length, r / length), section(rings, x, r));
    if (angularReads > 0) ++requests;
    assert.equal(globe(x, r, 0), rayRadius(rings, x, r));
  }
  assert.equal(requests, 0);
  assert.ok(axisReads <= 8 * count);
  // The ordinary rays skip the angle table. An exact knot must recover
  // the original tie rule, then an ordinary ray can skip it again.
  const diagonal = AutoMovieGeometryMath.hypot(1, 1);
  assert.equal(locate(1, 1, 1 / diagonal, 1 / diagonal), 1);
  assert.ok(angularReads > 0);
  angularReads = 0;
  const first = AutoMovieGeometryMath.hypot(1, 0.2);
  assert.equal(locate(1, 0.2, 1 / first, 0.2 / first), 0);
  assert.equal(angularReads, 0);
});

test("the globe keeps its angular tie order at poles, open ends and adjacent knots", () => {
  const meridians: Ring[][] = [
    [[2, 0], [1, 1], [2, 2], [0, 1], [-1, 1], [-1, 0]],
    [[2, 1], [4, 2], [0, 1], [-2, 1], [-4, 2]],
    [[2, 0], [-2, 0]],
    [[1, 0], [2, 0], [0, 1], [-2, 0], [-1, 0]],
    [[2, 1e-16], [1, 1e-15], [0, 0.5], [-1, 1e-15], [-2, 1e-16]],
  ];
  const rays: Ring[] = [
    [1, 0], [-1, 0], [0, 1], [1, 1], [1, 1 + Number.EPSILON], [1, 1 - Number.EPSILON],
    [2, 1], [-2, 1], [-1, 0.25], [1, 0.25], [2, 3], [-2, 3], [1, 0],
    [1, 1e-18], [-1, 1e-18], [Number.MIN_VALUE, Number.MIN_VALUE], [1e280, 1e279], [0, 0],
    ...Array.from({ length: 65 }, (_, i): Ring => [32 - i, 7]),
  ];
  for (const rings of meridians) {
    const input = rings.flatMap(([x, r]) => [x, r, 0]);
    const read = prepareHumanGlobeRadius(input);
    input.fill(0);
    for (const [x, r] of [...rays, ...rings, ...rays.slice().reverse()])
      assert.equal(read(x, r, 0), rayRadius(rings, x, AutoMovieGeometryMath.hypot(r, 0)));
    const closed = rings[0]![1] === 0;
    assert.equal(Number.isFinite(read.bound!.maxRadius), closed);
    assert.equal(Number.isFinite(read.bound!.maxAlongSegment(1, 0, 0, 1, 0, 0)), closed);
  }
  assert.throws(() => prepareHumanGlobeRadius([1, 0, 0]), /fewer than two rings/u);
});

// Vertex 0 lies on the lid, vertex 1 on the free skin and vertex 2 on the skin that stays.
const [INNER, FREE, OUTER]: AutoMovieVector3Tuple[] = [[0.012, 0.002, 0], [0.013, 0.004, 0], [0.014, 0.006, 0]];
const SIDE: IHumanLidRig.ISide = {
  eye: "rightEye",
  upper: "rightUpperLid",
  lower: "rightLowerLid",
  centre: [0, 0, 0],
  radius: (): number => 0.012,
  equator: 0.012,
  marginGap: 0.001,
  margins: undefined,
  contact: 30,
  vertices: [0, 1, 2],
  gaps: new Float64Array([0.001, 0.001, 0.001]),
};

/** The three vertices, whose free one takes the mean of its two neighbours, told of each solve of a motion. */
function prepare(
  told: () => void = (): void => undefined,
  inner: AutoMovieVector3Tuple = INNER!,
  radius: IHumanLidRig.ISide["radius"] = SIDE.radius,
): Exterior {
  // Each answer lies in the same buffer, as a field may give it.
  const answer: Float64Array = new Float64Array(4);
  const field: AutoMovieGeometryHarmonicFieldOperations.IHarmonicField = {
    vertices: [1],
    row: Int32Array.from([-1, 0, -1]),
    boundary: {
      row: Int32Array.from([0, 0]),
      vertex: Int32Array.from([0, 2]),
      weight: Float64Array.from([1, 1]),
    },
    unanchored: [],
    solve: (load: Float64Array, channels: number): Float64Array => {
      if (channels === 1) return load.map((sum) => sum / 2);
      told();
      load.forEach((sum, k): void => {
        answer[k] = sum / 2;
      });
      return answer;
    },
  };
  return prepareHumanLidExterior(
    { ...SIDE, radius }, [...INNER!, ...FREE!, ...OUTER!],
    new Map<number, IHumanLidPoint>([[0, { rest: inner, gap: 0.001, turn: [0, 0, 0], lift: 0 }]]),
    new Map<number, IHumanLidPoint>([[1, { rest: FREE!, gap: 0.001, turn: [0, 0, 0], lift: 0 }]]),
    field,
  );
}

/** Place of the free vertex once both edges are where they are given. */
function lay(
  exterior: Exterior,
  inner: AutoMovieVector3Tuple,
  outer: AutoMovieVector3Tuple,
  radius: IHumanLidRig.ISide["radius"] = SIDE.radius,
): AutoMovieVector3Tuple {
  const carried: Map<number, IHumanLidShift> = new Map();
  const samples: Map<number, IHumanLidSample> = new Map([inner, FREE!, outer].map((point, v) =>
    [v, { posed: [...point], point: [...point], gap: 0.001, upper: 0, lower: 0, conform: 0 }]));
  exterior.project(samples, radius, carried);
  return [...samples.get(1)!.point];
}

test.each([8, 16])("Separate geometric lid and temple defects from tangent and lighting changes at %i views", (count) => {
  let solves = 0;
  const exterior = prepare(() => { ++solves; });
  const inspect = (outer: AutoMovieVector3Tuple, mirror: boolean, light: AutoMovieVector3Tuple) => {
    const section = lay(exterior, INNER!, outer);
    const edge = AutoMovieGeometrySolidVector.sub(section, INNER!);
    const temple: AutoMovieVector3Tuple = [0, 0, 0.002];
    const normal = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.cross(edge, temple))!;
    // Reflect only the U coordinate on a second island of this triangle.
    // The shared vertex still has one geometric normal.
    const tangent = AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.unit(edge)!, mirror ? -1 : 1);
    const handedness = Math.sign(AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.cross(normal, tangent), temple));
    const tilted = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.add(normal, AutoMovieGeometrySolidVector.scale(tangent, 0.25)))!;
    const views = Array.from({ length: count }, (_, i) => {
      const angle = i / (count - 1) * Math.PI / 2;
      const ray: AutoMovieVector3Tuple = [AutoMovieGeometryMath.cos(angle), 0, AutoMovieGeometryMath.sin(angle)];
      const flat = AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.cross(edge, ray));
      return { flat, facing: AutoMovieGeometrySolidVector.dot(normal, ray) };
    });
    return { geometry: { section, views, normal }, handedness, shade: AutoMovieGeometrySolidVector.dot(tilted, light) };
  };
  const front: AutoMovieVector3Tuple = [1, 0, 0];
  assert.equal(solves, 0);
  const rest = inspect(OUTER!, false, front);
  const island = inspect(OUTER!, true, front);
  const relit = inspect(OUTER!, false, [0, -1, 0]);
  assert.equal(solves, 1);
  assert.equal(island.handedness, -rest.handedness);
  for (const variant of [island, relit]) {
    assert.deepEqual(variant.geometry, rest.geometry);
    assert.notEqual(variant.shade, rest.shade);
  }
  const moved = inspect([0.014, 0.009, 0], false, front);
  assert.notDeepEqual(moved.geometry.views, rest.geometry.views);
  assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(moved.geometry.section, rest.geometry.section)) > 0.0001);
  // The unchanged inner edge still holds the rest load on undo.
  assert.deepEqual(inspect(OUTER!, false, front), rest);
  assert.equal(solves, 2);
  // Displace both edges to evict it. Undo now needs one fresh solution,
  // shared between the two edges.
  const low: AutoMovieVector3Tuple = [0.012, -0.001, 0];
  const high: AutoMovieVector3Tuple = [0.014, 0.009, 0];
  assert.deepEqual(lay(exterior, low, high), lay(prepare(), low, high));
  assert.equal(solves, 4);
  assert.deepEqual(inspect(OUTER!, false, front), rest);
  assert.equal(solves, 5);
});

test.each([8, 16])("rests each border length once across %i pose changes", (count): void => {
  let reads = 0;
  const rest = new Proxy(INNER!, {
    get(target, key) {
      if (key === "0" || key === "1" || key === "2") ++reads;
      return Reflect.get(target, key);
    },
  });
  const exterior = prepare(() => {}, rest);
  for (let j = 0; j < count; ++j) {
    const start: AutoMovieVector3Tuple = [0.012, j % 2 ? 0.004 : -0.001, 0];
    const end: AutoMovieVector3Tuple = [0.014, j % 3 ? 0.006 : 0.007, 0];
    assert.deepEqual(lay(exterior, start, end), lay(prepare(), start, end));
  }
  // Three components for the resting norm, then six for each cross
  // product and three for its dot product. The norm stays constant.
  assert.ok(reads <= 3 + 9 * count, JSON.stringify({ count, reads }));
});

test("an edge that did not move is not solved again, and any change of it is", (): void => {
  let solves: number = 0;
  const exterior: Exterior = prepare((): void => {
    ++solves;
  });
  const [low, high]: AutoMovieVector3Tuple[] = [[0.012, -0.001, 0], [0.014, 0.007, 0]];
  // At rest both edges ask for the same, and one solve answers both.
  const rows: readonly (readonly [inner: AutoMovieVector3Tuple, outer: AutoMovieVector3Tuple, solves: number])[] = [
    [INNER!, OUTER!, 1], [INNER!, OUTER!, 1], [low!, OUTER!, 2], [low!, high!, 3], [low!, high!, 3],
  ];
  for (const [inner, outer, asked] of rows) {
    const drawn: AutoMovieVector3Tuple = lay(exterior, inner, outer);
    assert.equal(solves, asked);
    lay(prepare(), inner, outer).forEach((one, k): void => assert.ok(Object.is(drawn[k], one)));
  }

  const extend = (y: number): AutoMovieVector3Tuple => exterior.extend(new Map([[2, [0, y, 0]]])).get(1)!;
  const still: AutoMovieVector3Tuple = extend(0);
  assert.equal(solves, 4);
  extend(0).forEach((one, k): void => assert.ok(Object.is(still[k], one)));
  assert.equal(solves, 4);
  assert.ok(!Object.is(extend(0.0005)[1], still[1]));
  assert.equal(solves, 5);

  // The least change of one component counts.
  lay(exterior, low!, [high![0], high![1], -1e-18]);
  assert.equal(solves, 6);

  // The answer that both edges shared stays as it is when one of them moves on.
  lay(exterior, INNER!, OUTER!);
  const before: number = solves;
  const moved: AutoMovieVector3Tuple = lay(exterior, INNER!, [0.014, 0.009, 0]);
  assert.equal(solves, before + 1);
  lay(prepare(), INNER!, [0.014, 0.009, 0]).forEach((one, k): void => assert.ok(Object.is(moved[k], one)));
});

test("the skin round a lid follows its own two edges and nothing that was laid before", (): void => {
  const far = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number => Math.max(...a.map((one, k) => Math.abs(one - b[k]!)));

  const exterior: Exterior = prepare();
  const poses: readonly (readonly [inner: AutoMovieVector3Tuple, outer: AutoMovieVector3Tuple])[] = [
    [INNER!, OUTER!], [[0.012, -0.001, 0], OUTER!], [INNER!, [0.014, 0.009, 0]], [[0.012, -0.001, 0], [0.014, 0.009, 0]], [INNER!, OUTER!],
  ];
  const laid: AutoMovieVector3Tuple[] = poses.map(([inner, outer]) => lay(exterior, inner, outer));
  assert.deepEqual(laid, poses.map(([inner, outer]) => lay(prepare(), inner, outer)));
  // At rest it stays. Each edge moves it, and in its own direction.
  assert.ok(far(laid[0]!, FREE!) < 1e-15);
  assert.ok(laid[1]![1] < FREE![1] - 1e-4);
  assert.ok(laid[2]![1] > FREE![1] + 1e-4);
  assert.ok(laid[3]![1] > laid[1]![1] && laid[3]![1] < laid[2]![1]);

  const extend = (own: Exterior, y: number): AutoMovieVector3Tuple => own.extend(new Map([[2, [0, y, 0]]])).get(1)!;
  assert.deepEqual([0.0005, 0].map((y) => extend(exterior, y)), [0.0005, 0].map((y) => extend(prepare(), y)));
  assert.ok(far(extend(exterior, 0), [0, 0, 0]) < 1e-15);
  assert.ok(extend(exterior, 0.0005)[1] > 1e-5);
  assert.equal(exterior.extend(new Map()).size, 0);
});

test.each([8, 16])("only rays that can reach the globe read its meridian for %i keys", (count) => {
  let reads = 0;
  const radius = Object.assign(() => {
    ++reads;
    return 0.012;
  }, { bound: { maxRadius: 0.012, maxAlongSegment: () => 0.012 } });
  const bounded = prepare(undefined, INNER!, radius);
  const reference = prepare();
  const outside = new Map<number, AutoMovieVector3Tuple>([[2, [0, 0.0001, 0]]]);
  for (let i = 0; i < count; ++i) {
    const moved: AutoMovieVector3Tuple = [0.012, 0.001 * i / count, 0];
    assert.deepEqual(lay(bounded, moved, OUTER!, radius), lay(reference, moved, OUTER!));
    assert.deepEqual(bounded.extend(outside), reference.extend(outside));
  }
  assert.equal(reads, 0);
  // The edge moves through the upper bound. Both kinds of pose must
  // sample the radius again, then leave it alone once the edge recedes.
  const inside = new Map<number, AutoMovieVector3Tuple>([[2, [-0.009, 0, 0]]]);
  assert.deepEqual(bounded.extend(inside), reference.extend(inside));
  const near: AutoMovieVector3Tuple = [0.004, 0.001, 0];
  assert.deepEqual(lay(bounded, near, near, radius), lay(reference, near, near));
  assert.equal(reads, 2);
  assert.deepEqual(lay(bounded, INNER!, OUTER!, radius), lay(reference, INNER!, OUTER!));
  assert.equal(reads, 2);
});
