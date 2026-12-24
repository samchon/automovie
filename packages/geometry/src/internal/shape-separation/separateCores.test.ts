import type { IAutoMoviePhysicalShape, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieGeometryQuaternion as Q } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 as V } from "../../math/algebra/AutoMovieGeometryVector3";
import { createRandom } from "../counter-random/createRandom";
import type { ISeparation } from "./ISeparation";
import { createSeparation } from "./createSeparation";
import { createSeparationWorkspace } from "./createSeparationWorkspace";
import { prepareSeparationCore } from "./prepareSeparationCore";
import { separateCores } from "./separateCores";

interface IPlaced {
  readonly shape: IAutoMoviePhysicalShape;
  readonly position: IAutoMovieVector3;
  readonly rotation: IAutoMovieQuaternion;
}
const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const base = { id: "solid", material: "skin", transform: { position: at(0, 0, 0), rotation: STILL } };
const sphere = (radius: number): IAutoMoviePhysicalShape => ({ ...base, kind: "sphere", radius });
const capsule = (halfLength: number, radius: number): IAutoMoviePhysicalShape => ({ ...base, kind: "capsule", halfLength, radius });
const box = (x: number, y: number, z: number): IAutoMoviePhysicalShape => ({ ...base, kind: "box", halfExtents: at(x, y, z) });
const hull = (points: IAutoMovieVector3[]): IAutoMoviePhysicalShape => ({ ...base, kind: "hull", points });
const place = (shape: IAutoMoviePhysicalShape, position: IAutoMovieVector3 = at(0, 0, 0), rotation: IAutoMovieQuaternion = STILL): IPlaced =>
  ({ shape, position, rotation });
const about = (x: number, y: number, z: number, degrees: number): IAutoMovieQuaternion => Q.prepareAxisAngle(at(x, y, z))(degrees);
const pack = ({ position: p, rotation: q }: IPlaced): Float64Array => Float64Array.of(p.x, p.y, p.z, q.x, q.y, q.z, q.w);

function separate(a: IPlaced, b: IPlaced, within: number = Infinity): ISeparation | null {
  const one = prepareSeparationCore(a.shape), two = prepareSeparationCore(b.shape);
  const out = createSeparation();
  return separateCores(one, pack(a), 0, two, pack(b), 0, within, createSeparationWorkspace([one, two]), out) ? out : null;
}

/** World points whose hull, grown by the radius, is the placed shape. */
function points({ shape, position, rotation }: IPlaced): IAutoMovieVector3[] {
  const own = shape.kind === "sphere" ? [at(0, 0, 0)]
    : shape.kind === "capsule" ? [at(0, -shape.halfLength, 0), at(0, shape.halfLength, 0)]
    : shape.kind === "hull" ? shape.points
    : [0, 1, 2, 3, 4, 5, 6, 7].map((i) => at((i & 1 ? 1 : -1) * shape.halfExtents.x,
      (i & 2 ? 1 : -1) * shape.halfExtents.y, (i & 4 ? 1 : -1) * shape.halfExtents.z));
  const local = own.map((point) => V.add(shape.transform.position, Q.rotateVector(shape.transform.rotation, point)));
  return local.map((point) => V.add(position, Q.rotateVector(rotation, point)));
}
const radius = ({ shape }: IPlaced): number => shape.kind === "sphere" || shape.kind === "capsule" ? shape.radius : 0;

const near = (actual: number, expected: number, tolerance: number = 1e-12): void =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not ${expected}`);
const nearPoint = (actual: IAutoMovieVector3, expected: IAutoMovieVector3): void => near(V.distance(actual, expected), 0, 1e-9);

/** Directions spread evenly over the sphere (Fibonacci lattice). */
const DIRECTIONS: readonly IAutoMovieVector3[] = Array.from({ length: 600 }, (_, i) => {
  const z = 1 - (2 * i + 1) / 600, turn = i * Math.PI * (3 - Math.sqrt(5));
  return at(Math.cos(turn) * Math.sqrt(1 - z * z), Math.sin(turn) * Math.sqrt(1 - z * z), z);
});

/**
 * The signed separation is the greatest gap that any direction leaves between
 * the supports of both solids. That needs neither solver: the answer's own
 * direction must leave exactly its distance and no other may leave more.
 */
function verify(a: IPlaced, b: IPlaced, read: ISeparation): void {
  const one = points(a), two = points(b);
  const reach = (list: readonly IAutoMovieVector3[], way: IAutoMovieVector3): number => Math.max(...list.map((p) => V.dot(p, way)));
  const gap = (way: IAutoMovieVector3): number => -reach(two, V.scale(way, -1)) - radius(b) - reach(one, way) - radius(a);
  near(V.length(read.normal), 1);
  near(gap(read.normal), read.distance, 1e-9);
  nearPoint(read.pointB, V.add(read.pointA, V.scale(read.normal, read.distance)));
  for (const way of DIRECTIONS) {
    assert.ok(gap(way) <= read.distance + 1e-9);
    assert.ok(V.dot(read.pointA, way) <= reach(one, way) + radius(a) + 1e-9);
    assert.ok(V.dot(read.pointB, way) <= reach(two, way) + radius(b) + 1e-9);
  }
}

const random = createRandom("0123456789abcdef");
let drawn: number = 0;
const between = (low: number, high: number): number => low + (high - low) * random.float(drawn++);
const turned = (): IAutoMovieQuaternion => {
  const axis = V.normalize(at(between(-1, 1), between(-1, 1), between(-1, 1)));
  return Q.prepareAxisAngle(axis)(between(-180, 180));
};
const somewhere = (size: number): IAutoMovieVector3 => at(between(-size, size), between(-size, size), between(-size, size));
const KINDS: readonly (() => IAutoMoviePhysicalShape)[] = [
  () => sphere(between(0.03, 0.2)),
  () => capsule(between(0.02, 0.3), between(0.01, 0.1)),
  () => box(between(0.02, 0.3), between(0.02, 0.3), between(0.02, 0.3)),
  () => hull(Array.from({ length: 14 }, () => somewhere(0.2))),
];

describe("separateCores", () => {
  for (const [i, first] of KINDS.entries())
    for (const [j, second] of KINDS.entries())
      it(`leaves the greatest gap over all directions, ${first().kind} and ${second().kind}`, () => {
        let inside = 0;
        for (let trial = 0; trial < 24; ++trial) {
          const carried = (shape: IAutoMoviePhysicalShape): IPlaced =>
            place({ ...shape, transform: { position: somewhere(0.1), rotation: turned() } }, somewhere(trial % 2 ? 0.5 : 0.08), turned());
          const a = carried(first()), b = carried(second());
          const read = separate(a, b)!;
          verify(a, b, read);
          if (read.distance < 0) ++inside;
          near(separate(b, a)!.distance, read.distance, 1e-12);
          assert.equal(separate(a, b, read.distance + 1e-6)!.distance, read.distance);
          assert.equal(separate(a, b, read.distance - 1e-6), null);
        }
        assert.ok(inside > 2 && inside < 22, `${KINDS.length * i + j}: ${inside} pairs overlap`);
      });

  it("changes by the velocities of its two points along the normal, apart and inside", () => {
    const step = 1e-6;
    let smooth = 0;
    for (let trial = 0; trial < 200; ++trial) {
      const kind = (): IAutoMoviePhysicalShape => KINDS[Math.floor(between(0, 4))]!();
      const a = place(kind(), somewhere(0.25), turned()), b = place(kind(), somewhere(0.25), turned());
      const read = separate(a, b)!;
      const velocity = somewhere(1), spin = V.normalize(somewhere(1)), rate = between(-1, 1);
      const moved = (time: number): number => separate(a, place(b.shape, V.add(b.position, V.scale(velocity, time)),
        Q.multiply(Q.prepareAxisAngle(spin)(rate * time * 180 / Math.PI), b.rotation)))!.distance;
      const after = (moved(step) - read.distance) / step, before = (read.distance - moved(-step)) / step;
      // Two facets of one depth make a kink, which has no single slope.
      if (Math.abs(after - before) > 1e-3) continue;
      ++smooth;
      const arm = V.subtract(read.pointB, b.position);
      near(V.dot(read.normal, V.add(velocity, V.cross(V.scale(spin, rate), arm))), (after + before) / 2, 1e-6);
    }
    assert.ok(smooth > 190);
  });

  it("parts capsules whose cores cross, across both", () => {
    const read = separate(place(capsule(0.3, 0.1)), place(capsule(0.2, 0.05), at(0.1, 0.1, 0), about(0, 0, 1, 90)))!;
    near(read.distance, -0.15);
    near(Math.abs(read.normal.z), 1);
    nearPoint(V.scale(V.add(read.pointA, read.pointB), 0.5), at(0, 0.1, read.normal.z * 0.025));
  });

  it("witnesses capsules on one line at the middle of their overlap", () => {
    const read = separate(place(capsule(0.2, 0.1)), place(capsule(0.2, 0.05), at(0, 0.1, 0)))!;
    near(read.distance, -0.15);
    near(read.normal.y, 0);
    near(read.pointA.y, 0.05);
  });

  it("witnesses parallel capsules at the middle of what they face", () => {
    const read = separate(place(capsule(0.2, 0.1)), place(capsule(0.2, 0.05), at(0.5, 0.2, 0)))!;
    near(read.distance, 0.35);
    nearPoint(read.pointA, at(0.1, 0.1, 0));
    nearPoint(read.pointB, at(0.45, 0.1, 0));
  });

  for (const lift of [0.2, 1e-7, 0, -0.1])
    it(`witnesses stacked boxes ${lift} apart at the middle of the shared face`, () => {
      const read = separate(place(box(0.5, 0.5, 0.5)), place(box(0.5, 0.5, 0.2), at(0.3, 1 + lift, 0.4)))!;
      near(read.distance, lift, 1e-12);
      // Coordinates of one metre round by an epsilon, which turns the
      // direction of a short gap by that over its length.
      near(V.distance(read.normal, at(0, 1, 0)), 0, 4 * Number.EPSILON / (lift > 0 ? lift : 1));
      nearPoint(read.pointA, at(0.15, 0.5, 0.35));
      nearPoint(read.pointB, at(0.15, 0.5 + lift, 0.35));
    });

  it("witnesses an edge on a face at the middle of the part that rests", () => {
    const lower = place(box(0.5, 0.5, 0.5));
    const upper = place(box(0.5, 0.5, 0.5), at(0.1, 0.5 + Math.SQRT1_2, 0.4), about(0, 0, 1, 45));
    const read = separate(lower, upper)!;
    near(read.distance, 0, 1e-12);
    nearPoint(read.pointA, at(0.1, 0.5, 0.2));
    nearPoint(separate(upper, lower)!.pointA, at(0.1, 0.5, 0.2));
  });

  it("parts crossed edges along their cross product", () => {
    const read = separate(place(box(0.5, 0.5, 0.5), at(0, 0, 0), about(0, 0, 1, 45)),
      place(box(0.5, 0.5, 0.5), at(0.05, Math.SQRT2 - 0.1, 0.1), about(1, 0, 0, 45)))!;
    near(read.distance, -0.1, 1e-12);
    nearPoint(read.normal, at(0, 1, 0));
    nearPoint(read.pointA, at(0, Math.SQRT1_2, 0.1));
  });

  it("leaves a container by its nearest side", () => {
    const read = separate(place(box(0.5, 0.6, 0.7)), place(box(0.1, 0.1, 0.1), at(0.2, 0, 0)))!;
    near(read.distance, -0.4);
    nearPoint(read.normal, at(1, 0, 0));
    nearPoint(read.pointA, at(0.5, 0, 0));
    nearPoint(read.pointB, at(0.1, 0, 0));
  });

  it("reads a sphere whose centre lies in a face, an edge or another centre", () => {
    const ball = place(sphere(0.1), at(0.5, 0.2, 0.1));
    const face = separate(place(box(0.5, 0.5, 0.5)), ball)!;
    near(face.distance, -0.1);
    nearPoint(face.normal, at(1, 0, 0));
    nearPoint(face.pointA, at(0.5, 0.2, 0.1));
    for (const [a, b, expected] of [
      [place(sphere(0.3)), place(sphere(0.1)), -0.4],
      [place(capsule(0.2, 0.1)), place(sphere(0.1), at(0, 0.05, 0)), -0.2],
      [place(box(0.5, 0.5, 0.5)), place(sphere(0.1), at(0.5, 0.5, 0)), -0.1],
    ] as const) {
      const read = separate(a, b)!;
      near(read.distance, expected);
      verify(a, b, read);
    }
  });

  it("reads a box without thickness", () => {
    const panel = place(box(0, 0.5, 0.5));
    near(separate(panel, place(sphere(0.1), at(0.3, 0, 0)))!.distance, 0.2);
    const across = separate(panel, place(box(0.1, 0.1, 0.1), at(0.04, 0, 0)))!;
    near(across.distance, -0.06);
    nearPoint(across.normal, at(1, 0, 0));
  });

  it("follows finely faceted, stretched solids to the end, however many supports that takes", () => {
    // Long flat lenses of 300 corners: many facets of nearly one distance lie between the start and the answer.
    const lens = hull(DIRECTIONS.filter((_, i) => i % 2 === 0).map(({ x, y, z }) => at(2 * x, 0.02 * y, 0.5 * z)));
    for (const [lift, turn] of [[0.3, 3], [0.05, 0.5], [0.041, 17]] as const) {
      const a = place(lens, at(0, 0, 0), about(1, 0, 0, turn)), b = place(lens, at(0.7, 0.3 + lift, 0.2), about(0, 0, 1, turn / 2));
      const read = separate(a, b)!;
      verify(a, b, read);
      near(separate(b, a)!.distance, read.distance, 1e-12);
    }
  });

  it("reads a hull that spans no volume as its flat face", () => {
    const read = separate(place(hull([at(0, 0, 0), at(1, 0, 0), at(0, 1, 0), at(1, 1, 0)])), place(sphere(0.1), at(0.5, 0.5, 0.4)))!;
    near(read.distance, 0.3);
    nearPoint(read.pointA, at(0.5, 0.5, 0));
  });

  it("shares one workspace between pairs of any size", () => {
    const list = [place(sphere(0.1), at(0.2, 0, 0)), place(hull(Array.from({ length: 40 }, () => somewhere(0.3)))),
      place(capsule(0.2, 0.1), at(0, 0.3, 0.1), turned()), place(box(0.2, 0.1, 0.3), at(0.1, 0.1, 0), turned())];
    const cores = list.map(({ shape }) => prepareSeparationCore(shape));
    const work = createSeparationWorkspace(cores), out = createSeparation();
    for (let round = 0; round < 2; ++round)
      for (const [i, a] of list.entries())
        for (const [j, b] of list.entries()) {
          if (i === j) continue;
          assert.equal(separateCores(cores[i]!, pack(a), 0, cores[j]!, pack(b), 0, -5, work, out), false);
          assert.equal(separateCores(cores[i]!, pack(a), 0, cores[j]!, pack(b), 0, Infinity, work, out), true);
          assert.deepEqual(out, separate(a, b));
        }
  });
});
