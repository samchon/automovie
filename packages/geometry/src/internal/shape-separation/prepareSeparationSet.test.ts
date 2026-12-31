import type { IAutoMoviePhysicalShape, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieGeometrySeparationOperations } from "../../index";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import type { ISeparationHalfSpace } from "./ISeparationHalfSpace";
import type { ISeparationSet } from "./ISeparationSet";
import { createSeparation } from "./createSeparation";
import { prepareSeparationSet } from "./prepareSeparationSet";

const STILL = { x: 0, y: 0, z: 0, w: 1 };
const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const sphere = (radius: number, position: IAutoMovieVector3 = at(0, 0, 0)): IAutoMoviePhysicalShape =>
  ({ id: "ball", material: "skin", transform: { position, rotation: STILL }, kind: "sphere", radius });
const slab = (x: number, y: number, z: number): IAutoMoviePhysicalShape =>
  ({ id: "slab", material: "skin", transform: { position: at(0, 0, 0), rotation: STILL }, kind: "box", halfExtents: at(x, y, z) });
const ground = (height: number, rotation = STILL): ISeparationHalfSpace =>
  ({ kind: "half-space", transform: { position: at(0, height, 0), rotation } });
const placed = (...places: IAutoMovieVector3[]): Float64Array =>
  Float64Array.from(places.flatMap(({ x, y, z }) => [x, y, z, 0, 0, 0, 1]));
const near = (actual: number, expected: number): void =>
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${actual} is not ${expected}`);
const nearPoint = (actual: IAutoMovieVector3, expected: IAutoMovieVector3): void => {
  near(actual.x, expected.x);
  near(actual.y, expected.y);
  near(actual.z, expected.z);
};
const names = (set: ISeparationSet, list: readonly number[] = set.pairs.map((_, i) => i)): string[] =>
  list.map((i) => `${set.pairs[i]!.first.body}${set.pairs[i]!.first.bone}-${set.pairs[i]!.second.body}${set.pairs[i]!.second.bone}`);

/** Four balls of 0.1 on the bones a, b, c and d. */
const chain: ISeparationSet.IBody = {
  bones: ["a", "b", "c", "d"],
  segments: ["a", "b", "c", "d"].map((bone) => ({ bone, shapes: [sphere(0.1)] })),
  joints: [{ parent: "a", child: "b" }, { parent: "b", child: "c" }, { parent: "c", child: "d" }],
  collisionExclusions: [{ a: "d", b: "b" }],
};

describe("prepareSeparationSet", () => {
  it("refines only the winner of disjoint compound intervals", () => {
    const cube = slab(1, 1, 1);
    const body = (...shapes: IAutoMoviePhysicalShape[]): ISeparationSet.IBody =>
      ({ bones: ["a"], segments: [{ bone: "a", shapes }] });
    function read(n: number, reverse: boolean) {
      const shapes = Array.from({ length: n }, (_, i) => ({
        ...cube, transform: { rotation: STILL, position: at(3 + i, 0, 0) },
      }));
      const set = prepareSeparationSet({
        bodies: [body(cube), body(...(reverse ? shapes.reverse() : shapes))], gap: () => 1,
      });
      const poses = [placed(at(0, 0, 0)), placed(at(0, 0, 0))];
      const out = createSeparation();
      const original = globalThis.BigInt;
      let conversions = 0;
      try {
        globalThis.BigInt = new Proxy(original, {
          apply(target, self, args) {
            ++conversions;
            return Reflect.apply(target, self, args);
          },
        });
        set.read(0, poses, out);
      } finally {
        globalThis.BigInt = original;
      }
      assert.equal(out.distance, 1);
      nearPoint(out.normal, at(1, 0, 0));
      return conversions;
    }
    const one = read(2, false);
    for (const n of [8, 16]) {
      // With the farthest box first every trial is a new incumbent. All
      // its bounds are disjoint, so no discarded pair needs a grid.
      const conversions = read(n, true);
      assert.ok(conversions <= one, n + " contenders: " + conversions + " conversions vs " + one);
    }
  });

  it("keeps declaration order for equal gaps across half spaces and solids", () => {
    const body = (...shapes: (IAutoMoviePhysicalShape | ISeparationHalfSpace)[]): ISeparationSet.IBody =>
      ({ bones: ["a"], segments: [{ bone: "a", shapes }] });
    const ball = sphere(0.5, at(0, 1, 0)), other = sphere(0.5, at(1.5, 1, 0));
    for (const planeFirst of [true, false])
      for (const reverse of [false, true]) {
        const compound = planeFirst ? body(ground(0), other) : body(other, ground(0));
        const bodies = [body(ball), compound];
        const set = prepareSeparationSet({ bodies: reverse ? bodies.reverse() : bodies, gap: () => 1 });
        const out = createSeparation();
        set.read(0, [placed(at(0, 0, 0)), placed(at(0, 0, 0))], out);
        assert.equal(out.distance, 0.5);
        const sign = reverse ? -1 : 1;
        nearPoint(out.normal, planeFirst ? at(0, -sign, 0) : at(sign, 0, 0));
      }
  });

  it("ranks compound witnesses before rounding a displaced box gap", () => {
    const cube = slab(1, 1, 1);
    const side = { ...cube, transform: { rotation: STILL, position: at(2.125, -2.125, 0) } };
    const body = (...shapes: IAutoMoviePhysicalShape[]): ISeparationSet.IBody =>
      ({ bones: ["a"], segments: [{ bone: "a", shapes }] });
    for (const reverse of [false, true])
      for (const shapes of [[cube, side], [side, cube]])
        for (const sign of [-1, 1]) {
          const bodies = [body(cube), body(...shapes)];
          const frames = [placed(at(0, sign * powerOfTwo(-54), 0)), placed(at(0, 2.125, 0))];
          if (reverse) { bodies.reverse(); frames.reverse(); }
          const set = prepareSeparationSet({ bodies, gap: () => 0.125 });
          const out = createSeparation();
          set.read(0, frames, out);
          const direction = reverse ? -1 : 1;
          nearPoint(out.normal, sign < 0 ? at(direction, 0, 0) : at(0, direction, 0));
          assert.equal(out.distance, sign < 0 ? 0.125 : 0.125 - powerOfTwo(-54));
          assert.deepEqual(set.near(frames, 0), sign < 0 ? [] : [0]);
        }
  });

  it("encloses the unrounded solid turn after its rounded centre cancels", () => {
    const rotation = { x: 0, y: 0, z: 0.6, w: 0.8 };
    for (const scale of [powerOfTwo(-300), 1, powerOfTwo(300)]) {
      const transform = { position: at(-0.28 * scale, -0.96 * scale, 0), rotation };
      const point: IAutoMoviePhysicalShape = {
        id: "point", kind: "hull", material: "skin", transform, points: [at(scale, 0, 0)],
      };
      const core = AutoMovieGeometrySeparationOperations.prepareSeparationCore(point);
      // z = 5404319552844595 / 2^53. The exact x component
      // 1 - 2z² exceeds its rounded 0.28 by more than 2^-56.
      const lower = powerOfTwo(-56) * scale;
      assert.deepEqual([...core.centre], [0, 0, 0]);
      assert.ok(core.reach >= lower);
      assert.ok(core.girth >= lower);
      const set = AutoMovieGeometrySeparationOperations.prepareSeparationSet({
        bodies: [point, sphere(1)].map((shape) => ({ bones: ["a"], segments: [{ bone: "a", shapes: [shape] }] })),
        gap: () => 0,
      });
      assert.ok(set.pairs[0]!.first.reach >= lower);
    }
  });

  it("keeps a sphere on a shared solid and link rotation at a strict cutoff", () => {
    const radius = powerOfTwo(-56);
    const body = (shape: IAutoMoviePhysicalShape): ISeparationSet.IBody =>
      ({ bones: ["a"], segments: [{ bone: "a", shapes: [shape] }] });
    for (const z of [0.6, 0.8]) {
      const w = z === 0.6 ? 0.8 : 0.6;
      const rotation = { x: 0, y: 0, z, w };
      const transform = { position: at(0, 0, 0), rotation };
      const hull: IAutoMoviePhysicalShape = {
        id: "cube", kind: "hull", material: "skin", transform,
        points: Array.from({ length: 8 }, (_, i) => at(i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1)),
      };
      for (const shape of [hull, { ...slab(1, 1, 1), transform }])
        for (const x of [-0.75, 0.5, 0.75])
          for (const reverse of [false, true]) {
            const bodies = [body(shape), body(sphere(radius, at(x, 1, 0)))];
            const frames = [placed(transform.position), Float64Array.of(0, 0, 0, 0, 0, z, w)];
            if (reverse) {
              bodies.reverse();
              frames.reverse();
            }
            const set = AutoMovieGeometrySeparationOperations.prepareSeparationSet({ bodies, gap: () => 0 });
            const out = AutoMovieGeometrySeparationOperations.createSeparation();
            set.read(0, frames, out);
            assert.equal(out.distance, -radius);
            assert.deepEqual(set.near(frames, 0), [0]);
            assert.deepEqual(set.near(frames, -radius), []);
            const side = reverse ? -1 : 1;
            nearPoint(out.normal, at(-side * 2 * z * w, side * (1 - 2 * z * z), 0));
          }
    }
  });

  it("keeps a sphere on a plane that turns with its solid or with its bone", () => {
    const radius = powerOfTwo(-56);
    const length = Math.hypot(0.1, 0.5, 0.3, 0.8);
    const skew = { x: 0.1 / length, y: 0.5 / length, z: -0.3 / length, w: 0.8 / length };
    for (const [rotation, x, z] of [
      [{ x: 0, y: 0, z: 0.96, w: 0.28 }, 0.75, 0],
      [{ x: 0, y: 0, z: 0.28, w: 0.96 }, -0.75, 0],
      [skew, 0.75, 0], [skew, -0.625, 0.375], [skew, 3, -5],
    ] as const)
      for (const solid of [true, false])
        for (const reverse of [false, true]) {
          const { x: qx, y: qy, z: qz, w: qw } = rotation;
          const turned = Float64Array.of(0, 0, 0, qx, qy, qz, qw);
          const bodies: ISeparationSet.IBody[] = [
            { bones: ["a"], segments: [{ bone: "a", shapes: [sphere(radius, at(x, 0, z))] }] },
            { bones: ["b"], segments: [{ bone: "b", shapes: [ground(0, solid ? rotation : STILL)] }] },
          ];
          const frames = [turned, solid ? placed(at(0, 0, 0)) : turned];
          if (reverse) {
            bodies.reverse();
            frames.reverse();
          }
          const set = prepareSeparationSet({ bodies, gap: () => 0 });
          const out = createSeparation();
          // Both centre and plane take the same turn, so only the radius is left.
          assert.deepEqual(set.near(frames, 0), [0]);
          assert.deepEqual(set.near(frames, -radius), []);
          set.read(0, frames, out);
          assert.equal(out.distance, -radius);
        }
  });

  it("keeps a plane that turns about its bone and passes far beside it", () => {
    // The turned centre and the turned offset of the plane cancel along its tangent.
    const far = powerOfTwo(54);
    const rotation = { x: 0, y: 0, z: 0.96, w: 0.28 };
    const ball = { bones: ["a"], segments: [{ bone: "a", shapes: [sphere(0.25, at(far, 0.125, 0))] }] };
    const plane = { bones: ["b"], segments: [{ bone: "b", shapes: [{
      kind: "half-space" as const, transform: { position: at(far, 0, 0), rotation: STILL },
    }] }] };
    const frame = Float64Array.of(0, 0, 0, rotation.x, rotation.y, rotation.z, rotation.w);
    const set = prepareSeparationSet({ bodies: [ball, plane], gap: () => 0 });
    const out = createSeparation();
    set.read(0, [frame, frame], out);
    near(out.distance, -0.125);
    assert.deepEqual(set.near([frame, frame], 0), [0]);
    assert.deepEqual(set.near([frame, frame], -0.25), []);
  });

  it("compares the relative translation before rounding two placed cores", () => {
    const d = powerOfTwo(-56);
    const unit = slab(1, 1, 1);
    const capsule: IAutoMoviePhysicalShape = { id: "end", material: "skin", kind: "capsule",
      halfLength: 1, radius: 0.125, transform: { position: at(0, 0, 0), rotation: STILL } };
    const face: IAutoMoviePhysicalShape = { id: "face", material: "skin", kind: "hull",
      points: [at(-1, 0, -1), at(1, 0, -1), at(0, 0, 1)], transform: capsule.transform };
    for (const [a, b, span] of [[unit, unit, 2], [capsule, capsule, 2.25],
      [capsule, unit, 2.125], [capsule, face, 1.125]] as const)
      for (const turn of [false, true])
        for (const reverse of [false, true]) {
          const body = (shape: IAutoMoviePhysicalShape): ISeparationSet.IBody =>
            ({ bones: ["a"], segments: [{ bone: "a", shapes: [shape] }] });
          const frame = (y: number): Float64Array =>
            turn ? Float64Array.of(0, 0, y, 0.5, 0.5, 0.5, 0.5) : placed(at(0, y, 0));
          const set = AutoMovieGeometrySeparationOperations.prepareSeparationSet({
            bodies: reverse ? [body(b), body(a)] : [body(a), body(b)], gap: () => 0,
          });
          for (const y of [d, -d]) {
            const frames = reverse ? [frame(span), frame(y)] : [frame(y), frame(span)];
            const out = AutoMovieGeometrySeparationOperations.createSeparation();
            set.read(0, frames, out);
            assert.equal(out.distance, -y, `${a.kind}/${b.kind} at ${y}, turn ${turn}, reverse ${reverse}`);
            assert.deepEqual(set.near(frames, 0), y > 0 ? [0] : []);
            assert.deepEqual(set.near(frames, -y), []);
          }
        }
  });

  it("keeps the relative translation in the normal and the shared edge", () => {
    const d = powerOfTwo(-56);
    const body = { bones: ["a"], segments: [{ bone: "a", shapes: [slab(1, 1, 1)] }] };
    const set = AutoMovieGeometrySeparationOperations.prepareSeparationSet({ bodies: [body, body], gap: () => 0 });
    for (const sign of [1, -1]) {
      const frames = [placed(at(-3 * d, -4 * d, 0)), placed(at(2, 2, 0))];
      if (sign < 0) frames.reverse();
      const out = AutoMovieGeometrySeparationOperations.createSeparation();
      set.read(0, frames, out);
      assert.equal(out.distance, 5 * d);
      nearPoint(out.normal, at(sign * 0.6, sign * 0.8, 0));
      nearPoint(out.pointA, at(1, 1, 0));
      nearPoint(out.pointB, at(1, 1, 0));
      assert.deepEqual(set.near(frames, 5 * d), []);
      assert.deepEqual(set.near(frames, 6 * d), [0]);
      const corner = [placed(at(2 * d, d, 0)), placed(at(2, 2, 0))];
      if (sign < 0) corner.reverse();
      set.read(0, corner, out);
      assert.equal(out.distance, -d);
      nearPoint(out.normal, at(0, sign, 0));
    }
  });

  it("keeps the rotated support separate from a cancelling plane origin", () => {
    const far = powerOfTwo(54);
    const ball = { bones: ["a"], segments: [{ bone: "a", shapes: [sphere(0.25, at(far, 0.125, 0))] }] };
    for (const reverse of [false, true])
      for (const height of [-0.125, 0]) {
        const plane = { bones: ["b"], segments: [{ bone: "b", shapes: [ground(height)] }] };
        const frames = [0, 1].map((i) => Float64Array.of(0, i === 0 ? -far : 0, 0, 0.5, 0.5, 0.5, 0.5));
        if (reverse) frames.reverse();
        const set = AutoMovieGeometrySeparationOperations.prepareSeparationSet({ bodies: reverse ? [plane, ball] : [ball, plane], gap: () => 0 });
        const out = AutoMovieGeometrySeparationOperations.createSeparation();
        set.read(0, frames, out);
        assert.equal(out.distance, -0.125 - height);
        assert.deepEqual(reverse ? out.pointB : out.pointA, at(0, 0, -0.125));
        assert.deepEqual(reverse ? out.pointA : out.pointB, at(0, 0, height));
        assert.deepEqual(set.near(frames, 0), height === 0 ? [0] : []);
      }
  });

  it("keeps finite plane witnesses when the signed gap overflows", () => {
    const max = Number.MAX_VALUE;
    const ball = { bones: ["a"], segments: [{ bone: "a", shapes: [sphere(1, at(0, max, 0))] }] };
    const plane = { bones: ["b"], segments: [{ bone: "b", shapes: [ground(-max)] }] };
    for (const reverse of [false, true]) {
      const set = AutoMovieGeometrySeparationOperations.prepareSeparationSet({ bodies: reverse ? [plane, ball] : [ball, plane], gap: () => 0 });
      const out = AutoMovieGeometrySeparationOperations.createSeparation();
      set.read(0, [placed(at(0, 0, 0)), placed(at(0, 0, 0))], out);
      assert.equal(out.distance, Infinity);
      assert.deepEqual(reverse ? out.pointB : out.pointA, at(0, max, 0));
      assert.deepEqual(reverse ? out.pointA : out.pointB, at(0, -max, 0));
    }
  });

  it("orders plane gaps before rounding and keeps the first exact tie", () => {
    const frames = [placed(at(0, 0, 0)), placed(at(0, 0, 0))];
    const plane = { bones: ["b"], segments: [{ bone: "b", shapes: [ground(0.125)] }] };
    for (const reverse of [false, true])
      for (const first of [-1, 1])
        for (const tied of [false, true]) {
          const shapes = [first, -first].map((x) =>
            sphere(powerOfTwo(tied || x < 0 ? -57 : -58), at(x, 0.625, 0)));
          const balls = { bones: ["a"], segments: [{ bone: "a", shapes }] };
          const set = AutoMovieGeometrySeparationOperations.prepareSeparationSet({ bodies: reverse ? [plane, balls] : [balls, plane], gap: () => 0.5 });
          const out = AutoMovieGeometrySeparationOperations.createSeparation();
          set.read(0, frames, out);
          assert.equal(out.distance, 0.5);
          assert.equal(out.pointA.x, tied ? first : -1);
          assert.equal(out.pointB.x, tied ? first : -1);
          assert.deepEqual(set.near(frames, 0), [0]);
        }
  });

  it("projects the plane witness independently of a distant sphere", () => {
    const y = powerOfTwo(54);
    const frames = [placed(at(0, 0, 0)), placed(at(0, 0, 0))];
    const plane = { bones: ["b"], segments: [{ bone: "b", shapes: [ground(1)] }] };
    const ball = { bones: ["a"], segments: [{ bone: "a", shapes: [sphere(1, at(3, y, 4))] }] };
    for (const reverse of [false, true]) {
      const set = AutoMovieGeometrySeparationOperations.prepareSeparationSet({ bodies: reverse ? [plane, ball] : [ball, plane], gap: () => 0 });
      const out = AutoMovieGeometrySeparationOperations.createSeparation();
      set.read(0, frames, out);
      assert.equal(out.distance, y - 2);
      assert.deepEqual(reverse ? out.pointA : out.pointB, at(3, 1, 4));
      assert.deepEqual(reverse ? out.pointB : out.pointA, at(3, y, 4));
    }
  });

  it("keeps the plane offset relative to a shared large translation", () => {
    for (const y of [0, powerOfTwo(54), -powerOfTwo(54)]) {
      const ball = { bones: ["a"], segments: [{ bone: "a", shapes: [sphere(0.25, at(0, 0.3125, 0))] }] };
      const plane = { bones: ["b"], segments: [{ bone: "b", shapes: [ground(0.125)] }] };
      const frames = [placed(at(0, y, 0)), placed(at(0, y, 0))];
      for (const reverse of [false, true]) {
        const set = prepareSeparationSet({ bodies: reverse ? [plane, ball] : [ball, plane], gap: () => 0 });
        const out = createSeparation();
        assert.deepEqual(set.near(frames, 0), [0]);
        assert.deepEqual(set.near(frames, -0.0625), []);
        set.read(0, frames, out);
        assert.equal(out.distance, -0.0625);
        nearPoint(out.normal, at(0, reverse ? 1 : -1, 0));
        assert.equal((reverse ? out.pointA : out.pointB).y, y + 0.125);
      }
    }
  });

  it("admits a sub-ulp sphere support below a rounded plane cutoff", () => {
    const far = powerOfTwo(54);
    const ball = { bones: ["a"], segments: [{ bone: "a", shapes: [sphere(powerOfTwo(-56), at(0, 0.625, 0))] }] };
    const plane = { bones: ["b"], segments: [{ bone: "b", shapes: [ground(0.125)] }] };
    const frames = [placed(at(0, far, 0)), placed(at(0, far, 0))];
    for (const reverse of [false, true]) {
      const set = prepareSeparationSet({ bodies: reverse ? [plane, ball] : [ball, plane], gap: () => 0.5 });
      assert.deepEqual(set.near(frames, 0), [0]);
      assert.deepEqual(set.near(frames, -powerOfTwo(-54)), []);
    }
  });

  it("rotates a plane normal independently of its cancelling translation", () => {
    const far = powerOfTwo(54);
    const ball = { bones: ["a"], segments: [{ bone: "a", shapes: [sphere(0.25)] }] };
    const plane = { bones: ["b"], segments: [{ bone: "b", shapes: [ground(-far)] }] };
    for (const reverse of [false, true]) {
      const set = prepareSeparationSet({ bodies: reverse ? [plane, ball] : [ball, plane], gap: () => 0 });
      const frames = [placed(at(0, 0.125, 0)), placed(at(0, far, 0))];
      if (reverse) frames.reverse();
      const out = createSeparation();
      assert.deepEqual(set.near(frames, 0), [0]);
      set.read(0, frames, out);
      assert.equal(out.distance, -0.125);
      nearPoint(out.normal, at(0, reverse ? 1 : -1, 0));
      nearPoint(reverse ? out.pointA : out.pointB, at(0, 0, 0));
      nearPoint(reverse ? out.pointB : out.pointA, at(0, -0.125, 0));
    }
  });

  it("uses original capsule supports against a flat hull in either order", () => {
    const far = powerOfTwo(54);
    const capsule: IAutoMoviePhysicalShape = {
      id: "capsule", material: "skin", kind: "capsule", radius: 0.125, halfLength: 1,
      transform: { position: at(0, far, 0), rotation: STILL },
    };
    const hull: IAutoMoviePhysicalShape = {
      id: "hull", material: "skin", kind: "hull",
      points: [at(-1, 1.0625, -1), at(1, 1.0625, -1), at(0, 1.0625, 1)],
      transform: { position: at(0, 0, 0), rotation: STILL },
    };
    const bodies = [capsule, hull].map((shape) => ({
      bones: [shape.id], segments: [{ bone: shape.id, shapes: [shape] }],
    }));
    const frames = [placed(at(0, -far, 0)), placed(at(0, 0, 0))];
    for (const reverse of [false, true]) {
      if (reverse) { bodies.reverse(); frames.reverse(); }
      const set = prepareSeparationSet({ bodies, gap: () => 0 });
      const out = createSeparation();
      assert.deepEqual(set.near(frames, 0), [0]);
      assert.deepEqual(set.near(frames, -0.0625), []);
      set.read(0, frames, out);
      assert.equal(out.distance, -0.0625);
      nearPoint(reverse ? out.pointA : out.pointB, at(0, 1.0625, 0));
      nearPoint(reverse ? out.pointB : out.pointA, at(0, 1.125, 0));
    }
  });

  it("keeps a translated hull tip and its plane witness after cancellation", () => {
    const far = powerOfTwo(54);
    const shape: IAutoMoviePhysicalShape = {
      id: "hull", material: "skin", kind: "hull",
      points: [at(0, 0, 0), at(0, -1, 0), at(1, 0, 0), at(0, 0, 1)],
      transform: { position: at(0, far, 0), rotation: STILL },
    };
    const set = prepareSeparationSet({
      bodies: [
        { bones: ["a"], segments: [{ bone: "a", shapes: [shape] }] },
        { bones: ["b"], segments: [{ bone: "b", shapes: [ground(-0.75)] }] },
      ],
      gap: () => 0,
    });
    const frames = [placed(at(0, -far, 0)), placed(at(0, 0, 0))];
    const out = createSeparation();
    assert.deepEqual(set.near(frames, 0), [0]);
    set.read(0, frames, out);
    assert.equal(out.distance, -0.25);
    nearPoint(out.pointA, at(0, -1, 0));
    nearPoint(out.pointB, at(0, -0.75, 0));
  });

  it("keeps a strict gap below its rounded cutoff and the first of exact ties", () => {
    const r = powerOfTwo(-55);
    const body = (...shapes: IAutoMoviePhysicalShape[]) => ({
      bones: ["bone"], segments: [{ bone: "bone", shapes }],
    });
    const frames = [placed(at(0, 0, 0)), placed(at(0, 0, 0))];
    const atX = (x: number) => sphere(r, at(x, 0, 0));
    const single = prepareSeparationSet({ bodies: [body(atX(1)), body(atX(0))], gap: () => 1 });
    assert.deepEqual(single.near(frames, 0), [0]);
    assert.deepEqual(single.near(frames, -powerOfTwo(-53)), []);
    for (const x of [1, -1]) {
      const set = prepareSeparationSet({ bodies: [body(atX(x), atX(-x)), body(atX(0))], gap: () => 1 });
      const out = createSeparation();
      set.read(0, frames, out);
      assert.equal(out.distance, 1);
      assert.equal(out.pointA.x, x);
    }
  });

  it("ranks unequal sphere gaps before rounding in either declaration order", () => {
    const r = powerOfTwo(-56);
    const small = sphere(r, at(1, 0, 0));
    const large = sphere(2 * r, at(-1, 0, 0));
    const frames = [placed(at(0, 0, 0)), placed(at(0, 0, 0))];
    for (const order of [[small, large], [large, small]]) {
      const bodies = [order, [sphere(r)]].map((shapes) => ({
        bones: ["a"], segments: [{ bone: "a", shapes }],
      }));
      const set = prepareSeparationSet({ bodies, gap: () => 1 });
      const out = createSeparation();
      set.read(0, frames, out);
      assert.equal(out.pointA.x, -1);
    }
  });

  it("pairs a body's own parts without joints and declared exclusions", () => {
    assert.deepEqual(names(prepareSeparationSet({ bodies: [chain], gap: () => 0 })), ["0a-0c", "0a-0d"]);
  });

  it("pairs every part of two bodies and drops the pairs a caller declines", () => {
    const pair = { bones: ["a", "b"], segments: chain.segments.slice(0, 2), joints: chain.joints!.slice(0, 1) };
    const set = prepareSeparationSet({ bodies: [pair, pair],
      gap: (first, second) => first.bone === "b" && second.bone === "b" ? null : 0.02 });
    assert.deepEqual(names(set), ["0a-1a", "0a-1b", "0b-1a"]);
    assert.deepEqual(set.pairs.map(({ gap }) => gap), [0.02, 0.02, 0.02]);
  });

  it("lists the pairs inside the gap and the band and still reads the others", () => {
    const set = prepareSeparationSet({ bodies: [chain], gap: (_, { bone }) => bone === "c" ? -0.01 : 0.05 });
    // The gaps are 0.1 for a-c and 0.3 for a-d.
    const frames = [placed(at(0, 0, 0), at(9, 0, 0), at(0.3, 0, 0), at(0, 0.5, 0))];
    assert.deepEqual(names(set, set.near(frames, 0.1)), []);
    assert.deepEqual(names(set, set.near(frames, 0.12)), ["0a-0c"]);
    assert.deepEqual(names(set, set.near(frames, 0.26)), ["0a-0c", "0a-0d"]);
    assert.deepEqual(names(set, set.near(frames, 0.26, ({ second }) => second.bone === "c")), ["0a-0d"]);
    const out = createSeparation();
    set.read(1, frames, out);
    near(out.distance, 0.3);
    nearPoint(out.pointB, at(0, 0.4, 0));
    set.read(1, [placed(at(0, 0, 0), at(9, 0, 0), at(0.3, 0, 0), at(0, 70, 0))], out);
    near(out.distance, 69.8);
  });

  it("lists by depth when the gap allows an overlap", () => {
    const set = prepareSeparationSet({ bodies: [chain], gap: () => -0.05 });
    const frames = (x: number): Float64Array[] => [placed(at(0, 0, 0), at(9, 0, 0), at(x, 0, 0), at(0, 9, 0))];
    assert.deepEqual(names(set, set.near(frames(0.149), 0)), ["0a-0c"]);
    assert.deepEqual(names(set, set.near(frames(0.151), 0)), []);
  });

  it("lets the nearest shape speak for its bone", () => {
    const limb = { bones: ["limb"], segments: [{ bone: "limb", shapes: [sphere(0.1), sphere(0.2, at(1, 0, 0)), sphere(0.1, at(2, 0, 0))] }] };
    const prop = { bones: ["prop"], segments: [{ bone: "prop", shapes: [sphere(0.1, at(0, 3, 0)), sphere(0.1)] }] };
    const set = prepareSeparationSet({ bodies: [limb, prop], gap: () => 0 });
    const out = createSeparation();
    set.read(0, [placed(at(0, 0, 0)), placed(at(1.2, 0.5, 0))], out);
    near(out.distance, Math.hypot(0.2, 0.5) - 0.3);
  });

  it("reads a flat sole on a floor at its middle, from either side", () => {
    const foot = { bones: ["foot"], segments: [{ bone: "foot", shapes: [slab(0.05, 0.02, 0.12)] }] };
    const floor = { bones: ["floor"], segments: [{ bone: "floor", shapes: [ground(0.1)] }] };
    const out = createSeparation();
    for (const lift of [0.3, 0, -0.03]) {
      const frames = [placed(at(0.4, 0.12 + lift, 0.2)), placed(at(0, 0, 0))];
      prepareSeparationSet({ bodies: [foot, floor], gap: () => 0 }).read(0, frames, out);
      near(out.distance, lift);
      nearPoint(out.normal, at(0, -1, 0));
      nearPoint(out.pointA, at(0.4, 0.1 + lift, 0.2));
      nearPoint(out.pointB, at(0.4, 0.1, 0.2));
      const reversed = prepareSeparationSet({ bodies: [floor, foot], gap: () => 0 });
      reversed.read(0, [frames[1]!, frames[0]!], out);
      near(out.distance, lift);
      nearPoint(out.normal, at(0, 1, 0));
      nearPoint(out.pointA, at(0.4, 0.1, 0.2));
      assert.equal(reversed.near([frames[1]!, frames[0]!], 0.1).length, lift < 0.1 ? 1 : 0);
    }
  });

  it("reads a sloping half space that its body carries", () => {
    const ball = { bones: ["ball"], segments: [{ bone: "ball", shapes: [sphere(0.1)] }] };
    const slope = { bones: ["origin", "slope"], segments: [{ bone: "slope", shapes: [ground(0, AutoMovieGeometryQuaternion.prepareAxisAngle(at(0, 0, 1))(30))] }] };
    const out = createSeparation();
    prepareSeparationSet({ bodies: [ball, slope], gap: () => 0 })
      .read(0, [placed(at(0, 2, 0)), placed(at(5, 5, 5), at(0, 1, 0))], out);
    // The plane through (0, 1, 0) leans by 30 degrees about z.
    near(out.distance, Math.cos(Math.PI / 6) - 0.1);
    nearPoint(out.normal, at(0.5, -Math.cos(Math.PI / 6), 0));
  });

  it("makes no pair of two half spaces", () => {
    const floor = { bones: ["floor"], segments: [{ bone: "floor", shapes: [ground(0)] }] };
    assert.equal(prepareSeparationSet({ bodies: [floor, floor], gap: () => 0 }).pairs.length, 0);
  });

  it("refuses a segment that the placement does not hold", () => {
    assert.throws(() => prepareSeparationSet({ bodies: [{ ...chain, bones: ["a", "b"] }], gap: () => 0 }), RangeError);
  });

  it("keeps exact half-space separation and pruning for a capsule at a 2^54 local origin", () => {
    const origin: number = powerOfTwo(54);
    const farCapsule: IAutoMoviePhysicalShape = {
      id: "far_capsule",
      material: "skin",
      kind: "capsule",
      halfLength: 1,
      radius: 0.125,
      transform: { position: at(0, origin, 0), rotation: STILL },
    };
    const limb: ISeparationSet.IBody = {
      bones: ["limb"],
      segments: [{ bone: "limb", shapes: [farCapsule] }],
    };
    const floor: ISeparationSet.IBody = {
      bones: ["floor"],
      segments: [{ bone: "floor", shapes: [ground(origin - 2)] }],
    };
    const frames: Float64Array[] = [placed(at(0, 0, 0)), placed(at(0, 0, 0))];
    const set = prepareSeparationSet({ bodies: [limb, floor], gap: () => 0 });
    const out = createSeparation();
    set.read(0, frames, out);
    // Lower tip sits at origin - 1 - 0.125 above ground at origin - 2 -> 0.875 m (not 1.875 m).
    near(out.distance, 0.875);
    nearPoint(out.normal, at(0, -1, 0));
    assert.equal(out.only, true);
    assert.deepEqual(set.near(frames, 1.0), [0]);
    assert.deepEqual(set.near(frames, 0.5), []);

    const reversed = prepareSeparationSet({ bodies: [floor, limb], gap: () => 0 });
    reversed.read(0, frames, out);
    near(out.distance, 0.875);
    nearPoint(out.normal, at(0, 1, 0));
    assert.equal(out.only, true);
    assert.deepEqual(reversed.near(frames, 1.0), [0]);
    assert.deepEqual(reversed.near(frames, 0.5), []);

    // Cancelling bone translation (-origin) with local centre (+origin) over ground at y = -2.
    const lowFloor: ISeparationSet.IBody = {
      bones: ["floor"],
      segments: [{ bone: "floor", shapes: [ground(-2)] }],
    };
    const cancelledSet = prepareSeparationSet({ bodies: [limb, lowFloor], gap: () => 0 });
    const cancelledFrames: Float64Array[] = [placed(at(0, -origin, 0)), placed(at(0, 0, 0))];
    cancelledSet.read(0, cancelledFrames, out);
    near(out.distance, 0.875);
    assert.equal(out.only, true);
  });
});
