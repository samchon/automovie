import type { IAutoMoviePhysicalShape, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { createRandom } from "../counter-random/createRandom";
import type { ISeparation } from "./ISeparation";
import type { ISeparationCore } from "./ISeparationCore";
import type { ISeparationWorkspace } from "./ISeparationWorkspace";
import { boundSphereSeparation } from "./boundSphereSeparation";
import { compareSeparationGaps } from "./compareSeparationGaps";
import { compareSphereSeparations } from "./compareSphereSeparations";
import { createSeparation } from "./createSeparation";
import { createSeparationWorkspace } from "./createSeparationWorkspace";
import { prepareSeparationCore } from "./prepareSeparationCore";
import { separateCores } from "./separateCores";
import { upperSum } from "./upperSum";

/** Reads of the records that a search by simplices writes its corners to. No simplex is there without one. */
interface ISearch {
  count: number;
}
/** Buffers that tell when a search by simplices takes them. */
function watchWorkspace(cores: readonly ISeparationCore[], search: ISearch): ISeparationWorkspace {
  const work = createSeparationWorkspace(cores);
  const { supports } = work.simplex;
  for (const [i, record] of supports.entries())
    Object.defineProperty(supports, i, {
      get: () => {
        ++search.count;
        return record;
      },
    });
  return work;
}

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
const about = (x: number, y: number, z: number, degrees: number): IAutoMovieQuaternion => AutoMovieGeometryQuaternion.prepareAxisAngle(at(x, y, z))(degrees);
const pack = ({ position: p, rotation: q }: IPlaced): Float64Array => Float64Array.of(p.x, p.y, p.z, q.x, q.y, q.z, q.w);

function separate(a: IPlaced, b: IPlaced, within: number = Infinity, search: ISearch = { count: 0 }): ISeparation | null {
  const one = prepareSeparationCore(a.shape), two = prepareSeparationCore(b.shape);
  const out = createSeparation();
  return separateCores(one, pack(a), 0, two, pack(b), 0, within, watchWorkspace([one, two], search), out) ? out : null;
}

/** World points whose hull, grown by the radius, is the placed shape. */
function points({ shape, position, rotation }: IPlaced): IAutoMovieVector3[] {
  const own = shape.kind === "sphere" ? [at(0, 0, 0)]
    : shape.kind === "capsule" ? [at(0, -shape.halfLength, 0), at(0, shape.halfLength, 0)]
    : shape.kind === "hull" ? shape.points
    : [0, 1, 2, 3, 4, 5, 6, 7].map((i) => at((i & 1 ? 1 : -1) * shape.halfExtents.x,
      (i & 2 ? 1 : -1) * shape.halfExtents.y, (i & 4 ? 1 : -1) * shape.halfExtents.z));
  const local = own.map((point) => AutoMovieGeometryVector3.add(shape.transform.position, AutoMovieGeometryQuaternion.rotateVector(shape.transform.rotation, point)));
  return local.map((point) => AutoMovieGeometryVector3.add(position, AutoMovieGeometryQuaternion.rotateVector(rotation, point)));
}
const radius = ({ shape }: IPlaced): number => shape.kind === "sphere" || shape.kind === "capsule" ? shape.radius : 0;

const near = (actual: number, expected: number, tolerance: number = 1e-12): void =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not ${expected}`);
const nearPoint = (actual: IAutoMovieVector3, expected: IAutoMovieVector3): void => near(AutoMovieGeometryVector3.distance(actual, expected), 0, 1e-9);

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
  const reach = (list: readonly IAutoMovieVector3[], way: IAutoMovieVector3): number => Math.max(...list.map((p) => AutoMovieGeometryVector3.dot(p, way)));
  const gap = (way: IAutoMovieVector3): number => -reach(two, AutoMovieGeometryVector3.scale(way, -1)) - radius(b) - reach(one, way) - radius(a);
  near(AutoMovieGeometryVector3.length(read.normal), 1);
  near(gap(read.normal), read.distance, 1e-9);
  nearPoint(read.pointB, AutoMovieGeometryVector3.add(read.pointA, AutoMovieGeometryVector3.scale(read.normal, read.distance)));
  for (const way of DIRECTIONS) {
    assert.ok(gap(way) <= read.distance + 1e-9);
    assert.ok(AutoMovieGeometryVector3.dot(read.pointA, way) <= reach(one, way) + radius(a) + 1e-9);
    assert.ok(AutoMovieGeometryVector3.dot(read.pointB, way) <= reach(two, way) + radius(b) + 1e-9);
  }
}

const random = createRandom("0123456789abcdef");
let drawn: number = 0;
const between = (low: number, high: number): number => low + (high - low) * random.float(drawn++);
const turned = (): IAutoMovieQuaternion => {
  const axis = AutoMovieGeometryVector3.normalize(at(between(-1, 1), between(-1, 1), between(-1, 1)));
  return AutoMovieGeometryQuaternion.prepareAxisAngle(axis)(between(-180, 180));
};
const somewhere = (size: number): IAutoMovieVector3 => at(between(-size, size), between(-size, size), between(-size, size));
const KINDS: readonly (() => IAutoMoviePhysicalShape)[] = [
  () => sphere(between(0.03, 0.2)),
  () => capsule(between(0.02, 0.3), between(0.01, 0.1)),
  () => box(between(0.02, 0.3), between(0.02, 0.3), between(0.02, 0.3)),
  () => hull(Array.from({ length: 14 }, () => somewhere(0.2))),
];

describe("separateCores", () => {
  it("encloses all corners in the prepared capsule independent of length units", () => {
    const faults: string[] = [];
    for (const exponent of [0, -545, -511, 515]) {
      const h: number = powerOfTwo(exponent);
      const { axis, girth, reach } = prepareSeparationCore(box(h / 2, h / 2, h / 2));
      // Each candidate axis of the cube is parallel to a coordinate axis.
      // A corner's distance to the segment is therefore the length of
      // the three signed excesses over its coordinate intervals.
      const ends = Array.from(axis, (value) => value / h);
      let largest: number = 0;
      for (let i: number = 0; i < 8; ++i) {
        let square: number = 0;
        for (let j: number = 0; j < 3; ++j) {
          const coordinate: number = (i & (1 << j)) === 0 ? -0.5 : 0.5;
          const a = ends[j]!, b = ends[j + 3]!;
          const delta: number = Math.max(Math.min(a, b) - coordinate, coordinate - Math.max(a, b), 0);
          square += delta * delta;
        }
        largest = Math.max(largest, Math.sqrt(square));
      }
      if (girth / h >= largest && girth <= reach && reach / h === Math.sqrt(0.75)) continue;
      faults.push(`${exponent}: ${largest},${girth / h},${reach / h}`);
    }
    assert.deepEqual(faults, []);
  });

  it("bounds a signed irrational depth and ranks opposite signed roots", () => {
    const far = powerOfTwo(54);
    const solid = place({
      ...hull([at(0, 0, 0), at(4, 0, 0), at(0, 4, 0), at(0, 0, 4)]),
      transform: { position: at(far, 0, 0), rotation: STILL },
    }, at(-far, 0, 0));
    const a = prepareSeparationCore(solid.shape);
    const b = prepareSeparationCore(sphere(0.25));
    const work = createSeparationWorkspace([a, b]);
    const out = createSeparation();
    const read = (x: number, within: number) => separateCores(
      a, pack(solid), 0, b, pack(place(sphere(0.25), at(x, 1, 1))), 0, within, work, out,
    );
    assert.ok(read(1, 0));
    const depth = work.exact;
    assert.ok(depth?.interior);
    const { near: low, far: high } = work.sphere;
    // Distance to x+y+z=4 from (1,1,1) is 1/sqrt(3).
    const units = 1n << 53n;
    const square = (d: number) => 3n * BigInt((-d - 0.25) * Number(units)) ** 2n;
    assert.ok(square(low) > units * units && square(high) < units * units);
    nearPoint(out.pointA, at(4 / 3, 4 / 3, 4 / 3));
    assert.equal(read(1, low), false);
    assert.equal(read(1, high), true);
    assert.ok(read(3, Infinity));
    const external = work.exact;
    assert.ok(external && !external.interior);
    assert.equal(compareSeparationGaps(depth, external), -1);
    assert.equal(compareSeparationGaps(external, depth), 1);
    assert.equal(compareSeparationGaps(depth, depth), 0);
  });

  it("classifies degenerate hulls before moving their local origin", () => {
    const far = powerOfTwo(54);
    const solid = place({
      ...hull([at(0, -1, 0), at(0, 1, 0)]),
      transform: { position: at(far, 0, 0), rotation: STILL },
    }, at(-far, 0, 0));
    const out = separate(solid, place(sphere(0.25), at(0, 2, 0)));
    assert.ok(out);
    assert.equal(out.distance, 0.75);
    nearPoint(out.pointA, at(0, 1, 0));
  });

  it("uses the nearest supporting direction on a translated face or a medial tie", () => {
    const far = powerOfTwo(54);
    const solid = place({
      ...box(1, 1, 1), transform: { position: at(far, 0, 0), rotation: STILL },
    }, at(-far, 0, 0));
    for (const x of [0, 1]) {
      const read = separate(solid, place(sphere(0.25), at(x, 0, 0)));
      assert.ok(read);
      assert.equal(read.only, x === 1);
      assert.equal(read.distance, x - 1.25);
      nearPoint(read.pointA, at(1, 0, 0));
      nearPoint(read.pointB, at(x - 0.25, 0, 0));
    }
  });

  it("retains translated box penetration and a coincident capsule axis in either order", () => {
    const far = powerOfTwo(54);
    for (const [shape, offset, centre, r, gap] of [
      [box(1, 1, 1), at(far, 0, 0), at(0.5, 0, 0), 0.25, -0.75],
      [capsule(1, 0.125), at(0, far, 0), at(0, 0.5, 0), 0.125, -0.25],
    ] as const) {
      const solid = place({ ...shape, transform: { position: offset, rotation: STILL } },
        at(-offset.x, -offset.y, -offset.z));
      const ball = place(sphere(r), centre);
      for (const reverse of [false, true]) {
        const a = reverse ? ball : solid;
        const b = reverse ? solid : ball;
        const out = separate(a, b, 0);
        assert.ok(out);
        assert.equal(out.distance, gap);
        assert.equal(separate(a, b, gap), null);
        const normal = reverse ? AutoMovieGeometryVector3.scale(out.normal, -1) : out.normal;
        assert.equal(out.only, shape.kind === "box");
        if (shape.kind === "box") nearPoint(normal, at(1, 0, 0));
        else near(normal.y, 0);
        near(AutoMovieGeometryVector3.distance(normal, at(0, 0, 0)), 1);
        nearPoint(reverse ? out.pointA : out.pointB, AutoMovieGeometryVector3.subtract(centre, AutoMovieGeometryVector3.scale(normal, r)));
        nearPoint(reverse ? out.pointB : out.pointA, AutoMovieGeometryVector3.subtract(centre, AutoMovieGeometryVector3.scale(normal, r + gap)));
      }
    }
  });

  it("preserves a hull's nonzero mean in its bounds and its sphere projection", () => {
    const far = powerOfTwo(54);
    const shape = {
      ...hull([at(0, 0, 0), at(2, 0, 0), at(0, 1, 0), at(0, 0, 1)]),
      transform: { position: at(far, 0, 0), rotation: STILL },
    };
    const core = prepareSeparationCore(shape);
    assert.ok(core.reach >= Math.hypot(2, 0.25, 0.25));
    const solid = place(shape, at(-far, 0, 0));
    const ball = place(sphere(0.25), at(3, 0, 0));
    const out = separate(solid, ball);
    assert.ok(out);
    assert.equal(out.distance, 0.75);
    nearPoint(out.pointA, at(2, 0, 0));
    assert.equal(separate(ball, solid, 0.75), null);
  });

  it("leaves rejected sphere witnesses untouched on axial and diagonal readings", () => {
    const core = prepareSeparationCore(sphere(1));
    const work = createSeparationWorkspace([core]);
    const a: Float64Array = pack(place(sphere(1)));
    for (const point of [at(5, 0, 0), at(3, 4, 0)]) {
      const b: Float64Array = pack(place(sphere(1), point));
      work.found.fill(42);
      assert.equal(separateCores(core, a, 0, core, b, 0, 3, work, createSeparation()), false);
      assert.ok(work.found.every((value) => value === 42));
      assert.equal(work.sphere.near, 3);
    }
  });

  it("places each capsule end before comparing signed sphere gaps", () => {
    const zero = new Float64Array(3);
    const origin = pack(place(sphere(1)));
    const points = new Float64Array(10);
    const gap = { near: 0, far: 0, distance: 0 };
    const far: number = powerOfTwo(54);
    for (const [y, h, shift, radius, expected] of [
      [far, 1, -far, 1, 0.5], [1, powerOfTwo(-53), 0, 1.5, powerOfTwo(-53)],
    ] as const) {
      const centre = Float64Array.of(0, y, 0);
      const ends = Float64Array.of(0, -h, 0, 0, h, 0);
      const pose = pack(place(sphere(1), at(0, 0, shift), { x: 0.5, y: 0.5, z: 0.5, w: 0.5 }));
      boundSphereSeparation(pose, 0, origin, 0, ends, 3, zero, 0, -0.5, radius, gap, undefined, points, centre);
      assert.deepEqual(gap, { near: expected, far: expected, distance: expected });
      assert.equal(points[2], -1);
      assert.equal(points[6], 1.5);
      assert.equal(compareSphereSeparations(
        pose, 0, origin, 0, ends, 3, -0.5, zero, 0, radius, ends, 0, -0.5, zero, 0, radius,
        centre, undefined, centre,
      ), shift === 0 ? 1 : 0);
    }
  });

  it("retains the order of two projections separated inside one residual tick", () => {
    const d = powerOfTwo(-54);
    const origin = pack(place(sphere(0.5)));
    const zero = new Float64Array(3);
    const bounds = { distance: 0, near: 0, far: 0 };
    for (const reverse of [false, true]) {
      const read = (tilted: boolean, radius: number) => {
        const pose = pack(place(sphere(radius), tilted ? at(2, 0, 0) : at(0, 2, 0)));
        const offset = tilted ? Float64Array.of(d, d / 2, 0) : Float64Array.of(0, d, 0);
        return reverse
          ? boundSphereSeparation(pose, 0, origin, 0, offset, 0, zero, 0, radius, radius, bounds)
          : boundSphereSeparation(origin, 0, pose, 0, zero, 0, offset, 0, radius, radius, bounds);
      };
      // Both gaps round to 1. The first distance squared exceeds
      // (2 + d)^2 by (d/2)^2, even after the scratch bounds are reused.
      const a = read(true, 0.5);
      assert.ok(a);
      assert.equal(bounds.distance, 1);
      const b = read(false, 0.5);
      assert.ok(b);
      assert.equal(bounds.distance, 1);
      // Increasing the radius sum by 1 isolates the original residual.
      read(true, 1);
      assert.deepEqual(bounds, { distance: d, near: d, far: d + powerOfTwo(-106) });
      read(false, 1);
      assert.deepEqual(bounds, { distance: d, near: d, far: d });
      assert.equal(compareSeparationGaps(a, b), 1);
      assert.equal(compareSeparationGaps(b, a), -1);
      assert.equal(compareSeparationGaps(a, read(true, 0.5)!), 0);
    }
  });

  it("resolves a requested sphere and box distance even away from contact and the cutoff", () => {
    const ball = place(sphere(0.1), at(0, 0.5, 0));
    const block = place(box(0.2, 0.2, 0.2), at(0.6, 0.5, 0));
    // In units of 2^-55 the input floats give 21617278211378380 - 7205759403792794
    // - 3602879701896397 = 10808639105689189. Halfway rounds to the even lower end.
    const near = 0.29999999999999993, far = 0.3;
    for (const [a, b] of [[ball, block], [block, ball]] as const) {
      const one = prepareSeparationCore(a.shape), two = prepareSeparationCore(b.shape);
      const first = pack(a), second = pack(b);
      const work = createSeparationWorkspace([one, two]), out = createSeparation();
      for (const within of [Infinity, 0.5, far]) {
        // The interval reader may stop with wider bounds.
        assert.ok(separateCores(one, first, 0, two, second, 0, within, work, out));
        const low = work.certified ? work.sphere.near : -upperSum(-out.distance, work.under);
        const high = work.certified ? work.sphere.far : upperSum(out.distance, work.over);
        assert.ok(low <= near && high >= far);

        assert.ok(separateCores(one, first, 0, two, second, 0, within, work, out, false, true));
        assert.ok(work.certified && work.exact);
        assert.equal(compareSeparationGaps(work.exact, {
          squared: 0n, radius: -10808639105689189n, scale: -55, denominator: 1n,
        }), 0);
        assert.deepEqual([work.under, work.over], [0, 0]);
        assert.deepEqual(work.sphere, { near, far, distance: near });
        assert.equal(out.distance, near);
        assert.deepEqual(out.normal, at(a === ball ? 1 : -1, 0, 0));
        assert.deepEqual(a === ball ? out.pointA : out.pointB, at(0.1, 0.5, 0));
        assert.deepEqual(a === block ? out.pointA : out.pointB, at(0.39999999999999997, 0.5, 0));
      }
      const untouched = createSeparation();
      assert.equal(separateCores(one, first, 0, two, second, 0, near, work, untouched, false, true), false);
      assert.deepEqual(untouched, createSeparation());
    }
  });

  it("orders admitted mixed sphere gaps which round to their strict cutoff", () => {
    const far: number = powerOfTwo(54);
    const ball = place(sphere(0.25));
    const one = prepareSeparationCore(ball.shape);
    for (const shape of [box(0.25, 1, 1), capsule(1, 0.25)]) {
      const two = prepareSeparationCore(shape);
      const work = createSeparationWorkspace([one, two]);
      const out = createSeparation();
      const read = (x: number) => {
        const first = place(shape, at(far, 0, 0));
        const second = place(ball.shape, at(x, 0, 0));
        assert.equal(separateCores(two, pack(first), 0, one, pack(second), 0, far, work, out), true);
        assert.equal(out.pointB.x, x + 0.25);
        assert.equal(out.distance, far);
        assert.deepEqual(work.sphere, { near: far - 2, far, distance: far });
        assert.ok(work.certified && work.exact);
        return work.exact;
      };
      const left = read(0);
      const right = read(0.125);
      assert.equal(compareSeparationGaps(left, right), 1);
      assert.equal(compareSeparationGaps(right, left), -1);
      assert.equal(compareSeparationGaps(left, read(0)), 0);
    }
  });

  it("preserves both mixed sphere supports before a strict cutoff", () => {
    for (const distance of [8, powerOfTwo(54)])
      for (const shape of [box(1, 1, 1), capsule(1, 1)]) {
        const far = place(shape, at(distance, 0, 0));
        const ball = place(sphere(1));
        for (const [a, b] of [[far, ball], [ball, far]] as const) {
          const one = prepareSeparationCore(a.shape), two = prepareSeparationCore(b.shape);
          const work = createSeparationWorkspace([one, two]);
          const gap: number = distance - 2;
          for (const out of [null, createSeparation()]) {
            assert.equal(separateCores(one, pack(a), 0, two, pack(b), 0, gap, work, out), false);
            assert.equal(separateCores(one, pack(a), 0, two, pack(b), 0, distance, work, out), true);
            if (!out) continue;
            assert.equal(out.distance, gap);
            assert.deepEqual(a === ball ? out.pointA : out.pointB, at(1, 0, 0));
            assert.deepEqual(a === far ? out.pointA : out.pointB, at(distance - 1, 0, 0));
          }
        }
      }
  });

  it("orders sphere gaps inside one rounding interval before breaking a tie", () => {
    const frame: Float64Array = pack(place(sphere(1)));
    const zero: Float64Array = new Float64Array(3);
    const e: number = Number.EPSILON;
    const one: Float64Array = Float64Array.of(1, e, 0);
    const two: Float64Array = Float64Array.of(2, e, 0);
    const first = { near: 0, far: 0, distance: 0 };
    const second = { near: 0, far: 0, distance: 0 };
    boundSphereSeparation(frame, 0, frame, 0, zero, 0, one, 0, -0.25, 0.75, first);
    boundSphereSeparation(frame, 0, frame, 0, zero, 0, two, 0, -0.25, 1.75, second);
    assert.deepEqual(first, second);
    assert.ok(first.near < first.far);
    // The increase e² / (sqrt(x² + e²) + x) decreases strictly with x.
    const compare = (a: Float64Array, ra: number, b: Float64Array, rb: number) =>
      compareSphereSeparations(frame, 0, frame, 0, zero, 0, -0.25, a, 0, ra, zero, 0, -0.25, b, 0, rb);
    assert.equal(compare(one, 0.75, two, 1.75), 1);
    assert.equal(compare(two, 1.75, one, 0.75), -1);
    assert.equal(compare(two, 1.75, two, 1.75), 0);
    assert.equal(compare(Float64Array.of(3, 4, 0), 5, zero, 0), 0);
    assert.equal(compare(Float64Array.of(3, 4, 0), 5, Float64Array.of(0, 0, 1), 1), 0);
  });

  it("keeps a negative radius sum when containment needs both witnesses", () => {
    const frame: Float64Array = pack(place(sphere(1)));
    const zero: Float64Array = new Float64Array(3);
    const centre: Float64Array = Float64Array.of(1, 0, 0);
    const points: Float64Array = new Float64Array(10);
    const gap = { near: 0, far: 0, distance: 0 };
    // The containing ball has radius one. The inner ball extends one
    // metre farther even before its centre moves a metre away.
    boundSphereSeparation(frame, 0, frame, 0, zero, 0, centre, 0, -2, 1, gap, undefined, points);
    assert.deepEqual(gap, { near: 2, far: 2, distance: 2 });
    assert.equal(points[4], -2);
    assert.equal(points[7], 0);
    // A tiny displacement and a tiny outer radius cancel exactly.
    const small: number = Number.EPSILON / 4;
    frame[0] = small;
    boundSphereSeparation(frame, 0, pack(place(sphere(1))), 0, zero, 0, zero, 0, -1, small, gap);
    assert.deepEqual(gap, { near: 1, far: 1, distance: 1 });
  });

  it("rounds each sphere witness from its own centre and radius", () => {
    const far: number = powerOfTwo(54);
    const origin = place(sphere(1));
    const remote = place(sphere(1), at(far, 0, 0));
    assert.equal(separate(remote, origin)!.pointB.x, 1);
    assert.equal(separate(origin, remote)!.pointA.x, 1);

    // The cyclic rotation puts a unit local offset along x. Adding the
    // radius before rounding moves the result past the midpoint at far + 2.
    const shifted = place({
      ...sphere(2), transform: { ...base.transform, position: at(0, 0, 1) },
    }, at(far, 0, 0), { x: 0.5, y: 0.5, z: 0.5, w: 0.5 });
    const next = place(sphere(1), at(far + 8, 0, 0));
    assert.equal(separate(shifted, next)!.pointA.x, far + 4);
    assert.equal(separate(next, shifted)!.pointB.x, far + 4);
  });

  it("keeps both sphere witnesses when the gap overflows", () => {
    const a = place(sphere(1), at(1e308, 0, 0));
    const b = place(sphere(1), at(-1e308, 0, 0));
    assert.equal(separate(a, b, Number.MAX_VALUE), null);
    const result = separate(a, b)!;
    assert.equal(result.distance, Infinity);
    assert.deepEqual(result.pointA, a.position);
    assert.deepEqual(result.pointB, b.position);
  });

  it("compares placed sphere centres before rounding the gap", () => {
    const tiny: number = Number.EPSILON / 4;
    const cases: [IPlaced, IPlaced, number][] = [
      [place(sphere(0.5), at(tiny, 0, 0)), place(sphere(0.5), at(1, 0, 0)), -tiny],
      [place(sphere(0.125), at(-2 * tiny, 0, 0)), place(sphere(0.125), at(1, 0, 0)), 0.75 + 2 * tiny],
      [place(sphere(0.5)), place(sphere(0.5), at(1, 0, 0)), 0],
      [place({ ...sphere(0.5), transform: { ...base.transform, position: at(0, tiny, 0) } },
        at(0, 0, 0), { x: 0.5, y: 0.5, z: 0.5, w: 0.5 }), place(sphere(0.5), at(0, 0, 1)), -tiny],
    ];
    for (const [first, second, gap] of cases)
      for (const [a, b] of [[first, second], [second, first]] as const) {
        const one = prepareSeparationCore(a.shape);
        const two = prepareSeparationCore(b.shape);
        const work = createSeparationWorkspace([one, two]);
        const out = createSeparation();
        for (const limit of [Infinity, gap, 0])
          for (const target of [out, null]) {
            const hit = separateCores(one, pack(a), 0, two, pack(b), 0, limit, work, target);
            assert.equal(hit, gap < limit);
            if (hit && target) assert.equal(target.distance, gap);
          }
      }
    const diagonal = place(sphere(Math.SQRT2 / 2), at(1, 1, 0));
    const overlap = separate(place(sphere(Math.SQRT2 / 2)), diagonal, 0);
    assert.ok(overlap && overlap.distance < 0);
  });

  it("keeps signed gaps and strict admission when lengths fit but squares do not", () => {
    const faults: string[] = [];
    for (const exponent of [0, -545, -511, 515]) {
      const h: number = powerOfTwo(exponent);
      const core = prepareSeparationCore(sphere(h / 64));
      const workspace = createSeparationWorkspace([core, core]);
      const out = createSeparation();
      const failures = new Map<string, number>();
      function check(name: string, ok: boolean): void {
        if (!ok) failures.set(name, 1 + (failures.get(name) ?? 0));
      }
      for (const [x, y, z, length] of [
        [1, 0, 0, 1], [0, 1, 0, 1], [0, 0, 1, 1], [3, 4, 0, 5],
        [0, 36, 0, 36], [0, -31, 0, 31], [0, 4, 0, 4],
        [0, 1 / 32, 0, 1 / 32], [0, 0, 1 / 64, 1 / 64],
      ] as const) {
        const one = pack(place(sphere(h / 64)));
        const two = pack(place(sphere(h / 64), at(h * x, h * y, h * z)));
        const gap: number = length - 1 / 32;
        for (const [a, b, sign] of [[one, two, 1], [two, one, -1]] as const) {
          const hit = separateCores(core, a, 0, core, b, 0, Infinity, workspace, out);
          check("read", hit);
          if (hit) {
            // Each component is rounded once on division, once per product
            // and once per addition when returned to the world frame.
            const error: number = 8 * Number.EPSILON * Math.max(1, length);
            check("gap", Math.abs(out.distance / h - gap) <= error);
            check("sign", Math.sign(out.distance) === Math.sign(gap));
            for (const [i, key] of (["x", "y", "z"] as const).entries()) {
              const expected: number = sign * [x, y, z][i]! / length;
              check("normal", Math.abs(out.normal[key] - expected) <= 8 * Number.EPSILON);
              check("A", Math.abs(out.pointA[key] / h - (a[i]! / h + expected / 64)) <= error);
              check("B", Math.abs(out.pointB[key] / h - (b[i]! / h - expected / 64)) <= error);
            }
          }
          if (length !== 1) continue;
          // The gap is 31h/32. Its adjacent values are half an epsilon times h away.
          for (const step of [-1, 0, 1]) {
            const within: number = h * (gap + step * Number.EPSILON / 2);
            for (const target of [out, null])
              check(target ? "strict" : "quick",
                separateCores(core, a, 0, core, b, 0, within, workspace, target) === (step > 0));
          }
        }
      }
      if (failures.size) faults.push(`${exponent}: ${JSON.stringify(Object.fromEntries(failures))}`);
    }
    assert.deepEqual(faults, []);
  });

  it("preserves an interior closest feature on a segment and a face after rescaling", () => {
    const faults: string[] = [];
    for (const exponent of [0, -545, -511, 515]) {
      const h: number = powerOfTwo(exponent);
      const ball: IPlaced = place(sphere(h / 8), at(h, h / 4, 0));
      for (const [shape, extent] of [[capsule(h / 2, h / 8), 1 / 8], [box(h / 2, h / 2, h / 2), 1 / 2]] as const) {
        for (const reverse of [false, true]) {
          const result = reverse ? separate(ball, place(shape)) : separate(place(shape), ball);
          const label: string = `${exponent} ${shape.kind} ${reverse}`;
          if (!result) {
            faults.push(`${label}: no hit`);
            continue;
          }
          const a = reverse ? result.pointB : result.pointA;
          const b = reverse ? result.pointA : result.pointB;
          // The perpendicular from the centre meets the segment or the face
          // at the same height. Compare in units of h at the feature tolerance.
          const errors: number[] = [
            result.distance / h - (7 / 8 - extent), result.normal.x - (reverse ? -1 : 1),
            result.normal.y, result.normal.z, a.x / h - extent, a.y / h - 1 / 4, a.z / h,
            b.x / h - 7 / 8, b.y / h - 1 / 4, b.z / h,
          ];
          if (errors.every((error) => Math.abs(error) <= 1e-9)) continue;
          faults.push(`${label}: ${errors.join(",")}`);
        }
      }
    }
    assert.deepEqual(faults, []);
  });

  it("keeps the signed distance between unequal balls in either order at a strict cutoff", () => {
    for (const h of [1, 1 / 64]) {
      const step = h * Number.EPSILON / 4;
      for (const [centre, small, gap] of [
        [h, h / 4 + step, -step],
        [h, h / 4, 0],
        [h, h / 4 - step, step],
        // The centre is now inside both balls. Rounding the first
        // subtraction alone would put the second one exactly at a tie.
        [h / 4 - step / 2, h / 4 + step, -3 * h / 4 - 2 * step],
      ] as const) {
        const large = place(sphere(3 * h / 4));
        const little = place(sphere(small), at(centre, 0, 0));
        for (const [a, b, sign] of [[large, little, 1], [little, large, -1]] as const) {
          const one = prepareSeparationCore(a.shape);
          const two = prepareSeparationCore(b.shape);
          const work = createSeparationWorkspace([one, two]);
          const out = createSeparation();
          for (const limit of [Infinity, gap, gap + 2 * step, gap - 2 * step])
            for (const target of [null, out]) {
              const found = separateCores(one, pack(a), 0, two, pack(b), 0, limit, work, target);
              assert.equal(found, gap < limit);
              if (!found || !target) continue;
              assert.equal(target.distance, gap);
              assert.equal(target.normal.x, sign);
              if (centre === h) {
                assert.equal(target.pointA.x, 3 * h / 4);
                assert.equal(target.pointB.x, 3 * h / 4);
              }
            }
        }
      }
    }
  });

  it("subtracts common local centres before adding a smaller separation", () => {
    const offset: number = powerOfTwo(54);
    const faults: string[] = [];
    for (const local of [0, offset]) {
      const shape = (radius: number): IAutoMoviePhysicalShape => ({
        ...sphere(radius), transform: { position: at(local, 0, 0), rotation: STILL },
      });
      for (const rotation of [STILL, { x: 0, y: 0, z: 0.6, w: 0.8 }]) {
        const origin = local === 0 ? at(offset, 0, 0) : at(-0.28 * local, -0.96 * local, 0);
        const one = place(shape(1.5), origin, rotation);
        const two = place(shape(1), at(origin.x + 4, origin.y, 0), rotation);
        for (const reverse of [false, true]) {
          const result = reverse ? separate(two, one) : separate(one, two);
          const label: string = `${local} ${rotation.z} ${reverse}`;
          // Both local offsets undergo the same rotation, so they cancel.
          // Twelve operations in the relative quaternion and normal transform.
          if (result && Math.abs(result.distance - 1.5) <= 12 * Number.EPSILON &&
            Math.abs(result.normal.x - (reverse ? -1 : 1)) <= 12 * Number.EPSILON &&
            Math.abs(result.normal.y) <= 12 * Number.EPSILON &&
            Math.abs(result.normal.z) <= 12 * Number.EPSILON) continue;
          faults.push(`${label}: ${result?.distance} ${result?.normal.x},${result?.normal.y}`);
        }
      }
    }
    assert.deepEqual(faults, []);
  });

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
      const velocity = somewhere(1), spin = AutoMovieGeometryVector3.normalize(somewhere(1)), rate = between(-1, 1);
      const moved = (time: number): number => separate(a, place(b.shape, AutoMovieGeometryVector3.add(b.position, AutoMovieGeometryVector3.scale(velocity, time)),
        AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.prepareAxisAngle(spin)(rate * time * 180 / Math.PI), b.rotation)))!.distance;
      const after = (moved(step) - read.distance) / step, before = (read.distance - moved(-step)) / step;
      // Two facets of one depth make a kink, which has no single slope.
      if (Math.abs(after - before) > 1e-3) continue;
      ++smooth;
      const arm = AutoMovieGeometryVector3.subtract(read.pointB, b.position);
      near(AutoMovieGeometryVector3.dot(read.normal, AutoMovieGeometryVector3.add(velocity, AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.scale(spin, rate), arm))), (after + before) / 2, 1e-6);
    }
    assert.ok(smooth > 190);
  });

  it("parts capsules whose cores cross, across both", () => {
    const read = separate(place(capsule(0.3, 0.1)), place(capsule(0.2, 0.05), at(0.1, 0.1, 0), about(0, 0, 1, 90)))!;
    near(read.distance, -0.15);
    near(Math.abs(read.normal.z), 1);
    nearPoint(AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(read.pointA, read.pointB), 0.5), at(0, 0.1, read.normal.z * 0.025));
  });

  it("reads two crossing capsules, or a capsule and a sphere, from their axes without a search", () => {
    // The axes run along y and along x, 0.5 apart on z. The nearest points stand at the middle
    // of one axis, and at the end of the other one where it stops short of the crossing.
    const upright = place(capsule(0.3, 0.1));
    const lying = (x: number): IPlaced => place(capsule(0.2, 0.05), at(x, 0.1, 0.5), about(0, 0, 1, 90));
    const search: ISearch = { count: 0 };
    const crossed = separate(upright, lying(0), Infinity, search)!;
    near(crossed.distance, 0.35);
    nearPoint(crossed.pointA, at(0, 0.1, 0.1));
    nearPoint(crossed.pointB, at(0, 0.1, 0.45));
    // The end of the axis at x = 1.2 stands 1.3 from the upright axis, 1.2 along x and 0.5 along z.
    const beside = separate(lying(1.4), upright, Infinity, search)!;
    near(beside.distance, 1.3 - 0.15);
    nearPoint(beside.pointB, at(0.1 * 1.2 / 1.3, 0.1, 0.1 * 0.5 / 1.3));
    const ball = separate(place(sphere(0.1), at(0.6, 0.2, 0.8)), upright, Infinity, search)!;
    near(ball.distance, 0.8);
    assert.equal(separate(upright, lying(0), 0.34, search), null);
    assert.equal(search.count, 0);
    // Parallel axes have a whole stretch of nearest points, which the search settles.
    near(separate(upright, place(capsule(0.2, 0.05), at(0.5, 0, 0)), Infinity, search)!.distance, 0.35);
    assert.ok(search.count > 0);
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
      near(AutoMovieGeometryVector3.distance(read.normal, at(0, 1, 0)), 0, 4 * Number.EPSILON / (lift > 0 ? lift : 1));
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

  it("certifies a slight overlap of finely sided prisms without pairing all their edges", () => {
    const depth = powerOfTwo(-40);
    for (const sides of [64, 256]) {
      const rim = Array.from({ length: sides }, (_, i) => 2 * Math.PI * (i + 0.5) / sides);
      const prism = hull(rim.flatMap((turn) => [-1, 1].map((z) => at(Math.cos(turn), Math.sin(turn), z))));
      const flat = Math.cos(Math.PI / sides);
      for (const [other, reach] of [[prism, flat], [box(1, 1, 1), 1]] as const) {
        const cores = [prism, other].map((shape) => prepareSeparationCore(shape)) as [ISeparationCore, ISeparationCore];
        const work = createSeparationWorkspace(cores), out = createSeparation();
        const frames = [place(prism), place(other, at(flat + reach - depth, 0, 0))].map(pack) as [Float64Array, Float64Array];
        const within = (limit: number): boolean =>
          separateCores(cores[0], frames[0], 0, cores[1], frames[1], 0, limit, work, out);
        assert.ok(within(0));
        assert.ok(work.certified);
        near(out.distance, -depth, 1e-15);
        nearPoint(out.normal, at(1, 0, 0));
        assert.ok(work.sphere.near <= out.distance && out.distance <= work.sphere.far);
        assert.equal(within(-2 * depth), false);
      }
    }
  });

  it("reads a hull that spans no volume as its flat face", () => {
    const read = separate(place(hull([at(0, 0, 0), at(1, 0, 0), at(0, 1, 0), at(1, 1, 0)])), place(sphere(0.1), at(0.5, 0.5, 0.4)))!;
    near(read.distance, 0.3);
    nearPoint(read.pointA, at(0.5, 0.5, 0));
  });

  it("answers a pair that is said to overlap alike, and without a search where it does", () => {
    const still = place(box(0.2, 0.3, 0.1));
    for (const shape of [box(0.1, 0.1, 0.1), capsule(0.2, 0.05), hull(Array.from({ length: 14 }, () => somewhere(0.2)))]) {
      const rotation = turned();
      const cores = [still.shape, shape].map((one) => prepareSeparationCore(one)) as [ISeparationCore, ISeparationCore];
      const search: ISearch = { count: 0 };
      const work = watchWorkspace(cores, search), [plain, told] = [createSeparation(), createSeparation()];
      const touch: number = separate(still, place(shape, at(1, 0, 0), rotation))!.distance;
      // From deep in each other over a touch, with less and more than the tolerance to either side, to well apart.
      for (const gap of [-0.15, -0.01, -1e-9, -1e-16, 0, 1e-16, 1e-9, 0.05]) for (const within of [Infinity, 0, -0.05]) {
        const moved = pack(place(shape, at(1 - touch + gap, 0, 0), rotation));
        const read = (out: ISeparation, met: boolean): boolean =>
          separateCores(cores[0], pack(still), 0, cores[1], moved, 0, within, work, out, met);
        assert.equal(read(told, true), read(plain, false));
        assert.deepEqual(told, plain);
      }
      const inside = pack(place(shape, at(0.01, 0.02, 0), rotation));
      assert.ok(search.count > 0);
      search.count = 0;
      assert.equal(separateCores(cores[0], pack(still), 0, cores[1], inside, 0, Infinity, work, told, true), true);
      assert.equal(search.count, 0);
      assert.ok(told.distance < 0);
    }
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

  it("prunes pairs separated beyond within by bounding sphere before reading capsule axes", () => {
    const aCore = prepareSeparationCore(box(0.2, 0.3, 0.1));
    const bCore = prepareSeparationCore(hull(Array.from({ length: 14 }, () => somewhere(0.2))));
    let axisReads: number = 0;
    const rawAxis: Float64Array = aCore.axis;
    const watchedA: ISeparationCore = {
      ...aCore,
      get axis(): Float64Array {
        ++axisReads;
        return rawAxis;
      },
    };
    const work = createSeparationWorkspace([watchedA, bCore]);
    const out = createSeparation();
    const pA = pack(place(box(0.2, 0.3, 0.1), at(0, 0, 0), turned()));
    const pFar = pack(place(box(0.2, 0.3, 0.1), at(5, 0, 0), turned()));
    const pNear = pack(place(box(0.2, 0.3, 0.1), at(0.6, 0, 0), turned()));

    // Far apart beyond within = 1: bounding sphere proves separation without touching capsule axes.
    assert.equal(separateCores(watchedA, pA, 0, bCore, pFar, 0, 1, work, out), false);
    assert.equal(axisReads, 0, `expected 0 axis reads on sphere-pruned pair, got ${axisReads}`);

    // Positive control: close pair within cutoff proceeds through capsule + narrowphase accurately.
    const exact = createSeparation();
    assert.equal(separateCores(watchedA, pA, 0, bCore, pNear, 0, 1, work, out), true);
    assert.equal(separateCores(aCore, pA, 0, bCore, pNear, 0, Infinity, work, exact), true);
    assert.ok(axisReads > 0, "expected close pair to read capsule axis");
    assert.deepEqual(out, exact);
  });

  it("orders a sphere and a rotated capsule using the exact perpendicular distance", () => {
    const aShape: IAutoMoviePhysicalShape = {
      id: "sphere_a",
      material: "skin",
      kind: "sphere",
      radius: 0.125,
      transform: { position: at(-17293822569102720, 5044031582654960, 0), rotation: STILL },
    };
    const bShape: IAutoMoviePhysicalShape = {
      id: "capsule_b",
      material: "skin",
      kind: "capsule",
      halfLength: 32,
      radius: 0.125,
      transform: { position: at(0, 18014398509481968, 0), rotation: STILL },
    };
    const aCore = prepareSeparationCore(aShape);
    const bCore = prepareSeparationCore(bShape);
    const boneA = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
    const boneB = Float64Array.of(0, 0, 0, 0, 0, 0.6, 0.8);
    const work = createSeparationWorkspace([aCore, bCore]);
    const freeAB = createSeparation();
    const cutAB = createSeparation();
    const freeBA = createSeparation();
    const cutBA = createSeparation();

    // Compute the perpendicular clearance independently. The given binary64
    // quaternion turns +Y to (x,y,0) / unit². The foot lies on the segment,
    // but rounding the turn before translation would lose the normal offset.
    const unit: bigint = 1n << 53n;
    const q: bigint = BigInt(boneB[5]! * Number(unit));
    const w: bigint = BigInt(boneB[6]! * Number(unit));
    const x: bigint = -2n * q * w;
    const y: bigint = unit * unit - 2n * q * q;
    const square: bigint = x * x + y * y;
    const px: bigint = BigInt(aShape.transform.position.x);
    const py: bigint = BigInt(aShape.transform.position.y);
    const along: bigint = (px * x + py * y) * unit * unit - BigInt(bShape.transform.position.y) * square;
    const across: bigint = px * y - py * x;
    assert.ok(along >= -32n * square && along <= 32n * square);
    assert.ok(16n * across * across > 9n * square);
    const gap: number = Math.abs(Number(across)) / Math.sqrt(Number(square)) - 0.25;
    for (const [a, pa, b, pb, free, cut] of [
      [aCore, boneA, bCore, boneB, freeAB, cutAB],
      [bCore, boneB, aCore, boneA, freeBA, cutBA],
    ] as const) {
      assert.ok(separateCores(a, pa, 0, b, pb, 0, Infinity, work, free));
      near(free.distance, gap, 4 * Number.EPSILON);
      for (const out of [null, cut]) {
        assert.equal(separateCores(a, pa, 0, b, pb, 0, 0.5, work, out), false);
        assert.equal(separateCores(a, pa, 0, b, pb, 0, 0.75, work, out), true);
      }
      assert.deepEqual(cut, free);
    }
  });

  it("keeps an overlapping capsule at a translated and rotated local centre", () => {
    const far: number = powerOfTwo(54);
    const rod = place({
      ...capsule(0.25, 0.125), transform: { rotation: STILL, position: at(far, 1, 0) },
    }, at(0, -far, -1), { x: 0.5, y: 0.5, z: 0.5, w: 0.5 });
    const ball = place(sphere(0.125), at(0, 0, 0.375));
    for (const [a, b] of [[rod, ball], [ball, rod]] as const) {
      assert.equal(separate(a, b, -0.125), null);
      const hit = separate(a, b, 0)!;
      assert.equal(hit.distance, -0.125);
      assert.deepEqual(hit.normal, at(0, 0, a === rod ? 1 : -1));
      assert.deepEqual(hit.pointA, at(0, 0, a === rod ? 0.375 : 0.25));
      assert.deepEqual(hit.pointB, at(0, 0, a === rod ? 0.25 : 0.375));
    }
  });

  it("preserves local capsule offsets, extent, edges, and girth at a 2^54 local origin", () => {
    const origin: number = powerOfTwo(54);
    const upright: IAutoMoviePhysicalShape = {
      id: "far_upright_capsule",
      material: "skin",
      kind: "capsule",
      halfLength: 1,
      radius: 0.125,
      transform: { position: at(0, origin, 0), rotation: STILL },
    };
    const core = prepareSeparationCore(upright);
    assert.ok(core.offsets !== undefined, "expected centre-relative offsets on ISeparationCore");
    assert.deepEqual(Array.from(core.offsets), [0, -1, 0, 0, 1, 0]);
    assert.deepEqual(Array.from(core.centre), [0, origin, 0]);
    assert.equal(core.reach, 1.125);
    assert.equal(core.girth, 0.125);
    assert.equal(core.edges.length, 15);
    assert.equal(core.edges[3], 0);
    assert.equal(core.edges[4], 1);
    assert.equal(core.edges[5], 0);

    // Rotated capsule at the same large local origin keeps its rotated local offsets and extent.
    const sideways: IAutoMoviePhysicalShape = {
      ...upright,
      id: "far_sideways_capsule",
      transform: { position: at(0, origin, 0), rotation: about(0, 0, 1, 90) },
    };
    const turnedCore = prepareSeparationCore(sideways);
    assert.ok(turnedCore.offsets !== undefined);
    near(turnedCore.offsets[0]!, 1);
    near(turnedCore.offsets[1]!, 0);
    near(turnedCore.offsets[2]!, 0);
    near(turnedCore.offsets[3]!, -1);
    near(turnedCore.offsets[4]!, 0);
    near(turnedCore.offsets[5]!, 0);
    near(turnedCore.reach, 1.125);
    near(turnedCore.girth, 0.125);
    assert.equal(turnedCore.edges.length, 15);
  });
});
